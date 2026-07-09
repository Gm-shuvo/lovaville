import {
  BaseResponseDto,
  DeleteFileDto,
  DeleteFileResponseDto,
  FileInfoDto,
  GetSignedUrlDto,
  IJwtPayload,
  MicroserviceClient,
  SignedUrlResponseDto,
  UserRole,
  UploadPurpose,
  UploadValidationResponseDto,
  ValidateFileDto,
} from '@app/common';
import { UPLOAD_PATTERNS } from '@app/microservices';
import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Inject,
  Logger,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';

@Controller('uploads')
@UseGuards(JwtGuard)
export class UploadsController {
  private readonly logger = new Logger(UploadsController.name);
  private readonly microserviceClient: MicroserviceClient;

  constructor(
    @Inject('UPLOAD_SERVICE') private readonly uploadServiceClient: ClientProxy,
  ) {
    this.microserviceClient = new MicroserviceClient();
  }

  @Post('signed-url')
  async getSignedUrl(
    @Body() request: GetSignedUrlDto,
    @CurrentUser() user: IJwtPayload,
  ): Promise<BaseResponseDto<SignedUrlResponseDto>> {
    this.logger.log(`Getting signed URL for user: ${user.sub}`);

    if (
      request.purpose === UploadPurpose.ADMIN_VIDEO ||
      request.purpose === UploadPurpose.ADMIN_VIDEO_THUMBNAIL
    ) {
      const hasManagerRole =
        user.roles?.includes(UserRole.ADMIN) ||
        user.roles?.includes(UserRole.MODERATOR);

      if (!hasManagerRole) {
        throw new ForbiddenException(
          'Only admin or moderator can upload admin videos',
        );
      }
    }

    // Attach user ID to the request
    const requestWithUser = {
      ...request,
      userId: user.sub,
    };

    return await this.microserviceClient.sendSafe<SignedUrlResponseDto>(
      this.uploadServiceClient,
      UPLOAD_PATTERNS.UPLOAD_GET_SIGNED_URL,
      requestWithUser,
    );
  }

  @Post('validate')
  async validateFile(
    @Body() request: ValidateFileDto,
    @CurrentUser() user: IJwtPayload,
  ): Promise<BaseResponseDto<UploadValidationResponseDto>> {
    this.logger.log(`Validating file for user: ${user.sub}`);

    // Attach user ID to the request for security
    const requestWithUser = {
      ...request,
      userId: user.sub,
    };

    return await this.microserviceClient.sendSafe<UploadValidationResponseDto>(
      this.uploadServiceClient,
      UPLOAD_PATTERNS.UPLOAD_VALIDATE_FILE,
      requestWithUser,
    );
  }

  @Delete(':fileKey')
  async deleteFile(
    @Param('fileKey') fileKey: string,
    @CurrentUser() user: IJwtPayload,
  ): Promise<BaseResponseDto<DeleteFileResponseDto>> {
    this.logger.log(`Deleting file: ${fileKey} for user: ${user.sub}`);

    const request: DeleteFileDto = {
      fileKey: decodeURIComponent(fileKey), // Decode URL-encoded file key
      userId: user.sub,
    };

    return await this.microserviceClient.sendSafe<DeleteFileResponseDto>(
      this.uploadServiceClient,
      UPLOAD_PATTERNS.UPLOAD_DELETE_FILE,
      request,
      { operation: 'deleteFile' },
    );
  }

  @Get()
  async listFiles(
    @CurrentUser() user: IJwtPayload,
    @Query('purpose') purpose?: UploadPurpose,
  ): Promise<BaseResponseDto<FileInfoDto[]>> {
    this.logger.log(`Listing files for user: ${user.sub}`);

    const request = {
      userId: user.sub,
      ...(purpose && { purpose }),
    };

    return await this.microserviceClient.sendSafe<FileInfoDto[]>(
      this.uploadServiceClient,
      UPLOAD_PATTERNS.UPLOAD_LIST_FILES,
      request,
    );
  }

  @Get('profile-pictures')
  async getProfilePictures(
    @CurrentUser() user: IJwtPayload,
  ): Promise<BaseResponseDto<FileInfoDto[]>> {
    this.logger.log(`Getting profile pictures for user: ${user.sub}`);

    const request = {
      userId: user.sub,
      purpose: UploadPurpose.PROFILE_PICTURE,
    };

    return await this.microserviceClient.sendSafe<FileInfoDto[]>(
      this.uploadServiceClient,
      UPLOAD_PATTERNS.UPLOAD_LIST_FILES,
      request,
    );
  }

  @Get('cover-pictures')
  async getCoverPictures(
    @CurrentUser() user: IJwtPayload,
  ): Promise<BaseResponseDto<FileInfoDto[]>> {
    this.logger.log(`Getting cover pictures for user: ${user.sub}`);

    const request = {
      userId: user.sub,
      purpose: UploadPurpose.COVER_PICTURE,
    };

    return await this.microserviceClient.sendSafe<FileInfoDto[]>(
      this.uploadServiceClient,
      UPLOAD_PATTERNS.UPLOAD_LIST_FILES,
      request,
    );
  }
}
