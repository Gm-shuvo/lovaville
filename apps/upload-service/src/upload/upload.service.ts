import {
  DeleteFileDto,
  DeleteFileResponseDto,
  FileInfoDto,
  FileType,
  GetSignedUrlDto,
  IUploadConfig,
  SignedUrlResponseDto,
  UploadPurpose,
  UploadValidationResponseDto,
  ValidateFileDto,
} from '@app/common';
import {
  DeleteObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UploadService {
  private readonly logger = new Logger(UploadService.name);
  private readonly s3Client: S3Client;
  private readonly bucketName: string;
  private readonly signedUrlExpiration: number;

  // File size limits (in bytes)
  private readonly FILE_SIZE_LIMITS = {
    [FileType.IMAGE]: 10 * 1024 * 1024, // 10MB
    [FileType.VIDEO]: 100 * 1024 * 1024, // 100MB
    [FileType.DOCUMENT]: 25 * 1024 * 1024, // 25MB
    [FileType.AUDIO]: 50 * 1024 * 1024, // 50MB
  };

  // Allowed content types
  private readonly ALLOWED_CONTENT_TYPES = {
    [FileType.IMAGE]: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
    [FileType.VIDEO]: [
      'video/mp4',
      'video/mpeg',
      'video/quicktime',
      'video/webm',
    ],
    [FileType.DOCUMENT]: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    [FileType.AUDIO]: ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4'],
  };

  constructor(private readonly configService: ConfigService) {
    const uploadConfig = this.configService.get<IUploadConfig>('upload');

    if (!uploadConfig?.s3.bucketName) {
      throw new Error(
        'S3 configuration is incomplete. Please check environment variables.',
      );
    }

    this.bucketName = uploadConfig.s3.bucketName;
    this.signedUrlExpiration = uploadConfig.s3.signedUrlExpiration;

    this.s3Client = new S3Client({
      region: uploadConfig.s3.region,
      credentials: {
        accessKeyId: uploadConfig.s3.accessKeyId,
        secretAccessKey: uploadConfig.s3.secretAccessKey,
      },
    });

    this.logger.log(
      `Upload service initialized with bucket: ${this.bucketName}`,
    );
  }

  async getSignedUrl(request: GetSignedUrlDto): Promise<SignedUrlResponseDto> {
    this.logger.log(`Generating signed URL for file: ${request.fileName}`);

    // Validate file type and content type
    this.validateFileTypeAndContentType(request.fileType, request.contentType);

    // Generate unique file key
    const fileKey = this.generateFileKey(
      request.fileName,
      request.purpose,
      request.userId,
    );

    try {
      // Generate signed URL for PUT operation (upload)
      const command = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: fileKey,
        ContentType: request.contentType,
        Metadata: {
          purpose: request.purpose,
          'file-type': request.fileType,
          ...(request.userId && { 'user-id': request.userId }),
        },
      });

      const signedUrl = await getSignedUrl(this.s3Client, command, {
        expiresIn: this.signedUrlExpiration,
      });

      const expiresAt = new Date(Date.now() + this.signedUrlExpiration * 1000);

      // For multipart form upload, provide the upload URL and fields
      const uploadUrl = signedUrl;

      // Additional fields for multipart form upload (not needed for PUT)
      const fields = {
        'Content-Type': request.contentType,
        'x-amz-meta-purpose': request.purpose,
        'x-amz-meta-file-type': request.fileType,
        ...(request.userId && { 'x-amz-meta-user-id': request.userId }),
      };

      this.logger.log(`Generated signed URL for file key: ${fileKey}`);

      return SignedUrlResponseDto.create({
        signedUrl,
        fileKey,
        expiresAt,
        uploadUrl,
        fields,
      });
    } catch (error) {
      this.logger.error(`Failed to generate signed URL: ${String(error)}`);
      throw new InternalServerErrorException('Failed to generate signed URL');
    }
  }

  async validateFile(
    request: ValidateFileDto,
  ): Promise<UploadValidationResponseDto> {
    this.logger.log(`Validating file: ${request.fileKey}`);

    try {
      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: request.fileKey,
      });

      const response = await this.s3Client.send(command);

      // Extract metadata
      const purpose = response.Metadata?.['purpose'] as UploadPurpose;
      const fileType = response.Metadata?.['file-type'] as FileType;
      const userId = response.Metadata?.['user-id'];

      // Validate user ownership if userId is provided
      if (request.userId && userId && userId !== request.userId) {
        return UploadValidationResponseDto.error('Access denied to this file');
      }

      // Generate CloudFront URL instead of signed S3 URL
      const cloudFrontUrl = this.generateCloudFrontUrl(request.fileKey);

      const fileInfo = FileInfoDto.create({
        fileKey: request.fileKey,
        fileName: this.extractFileNameFromKey(request.fileKey),
        fileType,
        purpose,
        contentType: response.ContentType ?? 'application/octet-stream',
        size: response.ContentLength,
        uploadedAt: response.LastModified ?? new Date(),
        userId,
        url: cloudFrontUrl, // Use CloudFront URL instead of signed URL
      });

      this.logger.log(`File validation successful: ${request.fileKey}`);
      return UploadValidationResponseDto.success(fileInfo);
    } catch (error: unknown) {
      if (
        error &&
        typeof error === 'object' &&
        'name' in error &&
        error.name === 'NotFound'
      ) {
        this.logger.warn(`File not found: ${request.fileKey}`);
        return UploadValidationResponseDto.error('File not found');
      }

      this.logger.error(`File validation failed: ${String(error)}`);
      throw new InternalServerErrorException('Failed to validate file');
    }
  }

  async deleteFile(request: DeleteFileDto): Promise<DeleteFileResponseDto> {
    this.logger.log(`Deleting file: ${request.fileKey}`);

    try {
      // First validate file exists and user has permission
      const validation = await this.validateFile(request);
      if (!validation.isValid) {
        return DeleteFileResponseDto.error(
          request.fileKey,
          validation.error ?? 'File not found',
        );
      }

      // Check user ownership
      if (
        request.userId &&
        validation.fileInfo?.userId &&
        validation.fileInfo.userId !== request.userId
      ) {
        return DeleteFileResponseDto.error(
          request.fileKey,
          'Access denied to delete this file',
        );
      }

      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: request.fileKey,
      });

      await this.s3Client.send(command);

      this.logger.log(`File deleted successfully: ${request.fileKey}`);
      return DeleteFileResponseDto.success(request.fileKey);
    } catch (error) {
      this.logger.error(`Failed to delete file: ${error}`);
      return DeleteFileResponseDto.error(
        request.fileKey,
        'Failed to delete file',
      );
    }
  }

  async listUserFiles(
    userId: string,
    purpose?: UploadPurpose,
  ): Promise<FileInfoDto[]> {
    this.logger.log(`Listing files for user: ${userId}`);

    try {
      const prefix = `users/${userId}/`;
      const command = new ListObjectsV2Command({
        Bucket: this.bucketName,
        Prefix: prefix,
        MaxKeys: 100, // Limit to prevent large responses
      });

      const response = await this.s3Client.send(command);
      const files: FileInfoDto[] = [];

      if (response.Contents) {
        for (const object of response.Contents) {
          if (!object.Key) continue;

          try {
            // Get metadata for each file
            const headCommand = new HeadObjectCommand({
              Bucket: this.bucketName,
              Key: object.Key,
            });
            const metadata = await this.s3Client.send(headCommand);

            const filePurpose = metadata.Metadata?.['purpose'] as UploadPurpose;
            const fileType = metadata.Metadata?.['file-type'] as FileType;

            if (purpose && filePurpose !== purpose) continue;

            // Generate CloudFront URL instead of signed URL
            const cloudFrontUrl = this.generateCloudFrontUrl(object.Key);

            files.push(
              FileInfoDto.create({
                fileKey: object.Key,
                fileName: this.extractFileNameFromKey(object.Key),
                fileType,
                purpose: filePurpose,
                contentType: metadata.ContentType ?? 'application/octet-stream',
                size: object.Size,
                uploadedAt: object.LastModified ?? new Date(),
                userId,
                url: cloudFrontUrl,
              }),
            );
          } catch {
            this.logger.warn(`Failed to get metadata for file: ${object.Key}`);
            continue;
          }
        }
      }

      this.logger.log(`Found ${files.length} files for user: ${userId}`);
      return files;
    } catch (error) {
      this.logger.error(
        `Failed to list files for user ${userId}: ${String(error)}`,
      );
      throw new InternalServerErrorException('Failed to list files');
    }
  }

  private validateFileTypeAndContentType(
    fileType: FileType,
    contentType: string,
  ): void {
    const allowedTypes = this.ALLOWED_CONTENT_TYPES[fileType];
    if (!allowedTypes.includes(contentType)) {
      throw new BadRequestException(
        `Content type ${contentType} is not allowed for file type ${fileType}. Allowed types: ${allowedTypes.join(', ')}`,
      );
    }
  }

  private generateFileKey(
    fileName: string,
    purpose: UploadPurpose,
    userId?: string,
  ): string {
    const timestamp = Date.now();
    const uuid = uuidv4();

    const cleanFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');

    if (userId) {
      return `users/${userId}/${purpose}/${timestamp}-${uuid}-${cleanFileName}`;
    }

    return `public/${purpose}/${timestamp}-${uuid}-${cleanFileName}`;
  }

  private extractFileNameFromKey(fileKey: string): string {
    const parts = fileKey.split('/');
    const fullFileName = parts[parts.length - 1];

    const fileNameParts = fullFileName.split('-');
    if (fileNameParts.length >= 3) {
      return fileNameParts.slice(2).join('-');
    }

    return fullFileName;
  }

  private generateCloudFrontUrl(fileKey: string): string {
    const cloudFrontDomain = this.configService.get<string>(
      'upload.cloudfront.domain',
    );

    if (!cloudFrontDomain) {
      this.logger.warn(
        'CloudFront domain not configured, falling back to S3 URL',
      );
      return `https://${this.bucketName}.s3.amazonaws.com/${fileKey}`;
    }

    return `https://${cloudFrontDomain}/${fileKey}`;
  }

  // Method to generate CloudFront URL with dynamic headers (for special cases)
  generateCloudFrontUrlWithHeaders(
    fileKey: string,
    filename?: string,
    disposition?: 'inline' | 'attachment',
  ): string {
    const baseUrl = this.generateCloudFrontUrl(fileKey);
    const params = new URLSearchParams();

    if (filename && disposition) {
      params.append(
        'response-content-disposition',
        `${disposition}; filename="${filename}"`,
      );
    }

    return params.toString() ? `${baseUrl}?${params.toString()}` : baseUrl;
  }
}
