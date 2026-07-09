import { FileType, UploadPurpose } from './upload-request.dto';

export class SignedUrlResponseDto {
  signedUrl!: string;
  fileKey!: string;
  expiresAt!: Date;
  uploadUrl!: string; // The URL to POST to for upload
  fields!: Record<string, string>; // Additional form fields for S3 POST

  static create(data: {
    signedUrl: string;
    fileKey: string;
    expiresAt: Date;
    uploadUrl: string;
    fields: Record<string, string>;
  }): SignedUrlResponseDto {
    const dto = new SignedUrlResponseDto();
    dto.signedUrl = data.signedUrl;
    dto.fileKey = data.fileKey;
    dto.expiresAt = data.expiresAt;
    dto.uploadUrl = data.uploadUrl;
    dto.fields = data.fields;
    return dto;
  }
}

export class FileInfoDto {
  fileKey!: string;
  fileName!: string;
  fileType!: FileType;
  purpose!: UploadPurpose;
  contentType!: string;
  size?: number;
  uploadedAt!: Date;
  userId?: string;
  url!: string; // Public URL for accessing the file

  static create(data: {
    fileKey: string;
    fileName: string;
    fileType: FileType;
    purpose: UploadPurpose;
    contentType: string;
    size?: number;
    uploadedAt: Date;
    userId?: string;
    url: string;
  }): FileInfoDto {
    const dto = new FileInfoDto();
    dto.fileKey = data.fileKey;
    dto.fileName = data.fileName;
    dto.fileType = data.fileType;
    dto.purpose = data.purpose;
    dto.contentType = data.contentType;
    dto.size = data.size;
    dto.uploadedAt = data.uploadedAt;
    dto.userId = data.userId;
    dto.url = data.url;
    return dto;
  }
}

export class UploadValidationResponseDto {
  isValid!: boolean;
  fileInfo?: FileInfoDto;
  error?: string;

  static success(fileInfo: FileInfoDto): UploadValidationResponseDto {
    const dto = new UploadValidationResponseDto();
    dto.isValid = true;
    dto.fileInfo = fileInfo;
    return dto;
  }

  static error(error: string): UploadValidationResponseDto {
    const dto = new UploadValidationResponseDto();
    dto.isValid = false;
    dto.error = error;
    return dto;
  }
}

export class DeleteFileResponseDto {
  success!: boolean;
  message!: string;
  fileKey!: string;

  static success(fileKey: string): DeleteFileResponseDto {
    const dto = new DeleteFileResponseDto();
    dto.success = true;
    dto.message = 'File deleted successfully';
    dto.fileKey = fileKey;
    return dto;
  }

  static error(fileKey: string, message: string): DeleteFileResponseDto {
    const dto = new DeleteFileResponseDto();
    dto.success = false;
    dto.message = message;
    dto.fileKey = fileKey;
    return dto;
  }
}
