import {
  DeleteFileDto,
  DeleteFileResponseDto,
  FileInfoDto,
  GetSignedUrlDto,
  SignedUrlResponseDto,
  UploadPurpose,
  UploadValidationResponseDto,
  ValidateFileDto,
} from '@app/common';
import { UPLOAD_PATTERNS } from '@app/microservices';
import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { UploadService } from './upload.service';

@Controller()
export class UploadController {
  private readonly logger = new Logger(UploadController.name);

  constructor(private readonly uploadService: UploadService) {}

  @MessagePattern(UPLOAD_PATTERNS.UPLOAD_GET_SIGNED_URL)
  async getSignedUrl(
    @Payload() request: GetSignedUrlDto,
  ): Promise<SignedUrlResponseDto> {
    this.logger.log('Getting signed URL for upload');
    return this.uploadService.getSignedUrl(request);
  }

  @MessagePattern(UPLOAD_PATTERNS.UPLOAD_VALIDATE_FILE)
  async validateFile(
    @Payload() request: ValidateFileDto,
  ): Promise<UploadValidationResponseDto> {
    this.logger.log(`Validating file: ${request.fileKey}`);
    return this.uploadService.validateFile(request);
  }

  @MessagePattern(UPLOAD_PATTERNS.UPLOAD_DELETE_FILE)
  async deleteFile(
    @Payload() request: DeleteFileDto,
  ): Promise<DeleteFileResponseDto> {
    this.logger.log(`Deleting file: ${request.fileKey}`);
    return this.uploadService.deleteFile(request);
  }

  @MessagePattern(UPLOAD_PATTERNS.UPLOAD_LIST_FILES)
  async listFiles(
    @Payload() request: { userId: string; purpose?: UploadPurpose },
  ): Promise<FileInfoDto[]> {
    this.logger.log(`Listing files for user: ${request.userId}`);
    return this.uploadService.listUserFiles(request.userId, request.purpose);
  }
}
