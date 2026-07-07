import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Post,
  Put,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  BaseResponseDto,
  CheckAlbumAccessResponseDto,
  CreatePhotoDto,
  MicroserviceClient,
  PhotoResponseDto,
  PrivateAlbumAccessRequestResponseDto,
  PrivateAlbumAccessResponseDto,
  RequestPrivateAlbumAccessDto,
  RespondToAccessRequestDto,
  UpdatePhotoOrderDto,
  UserPhotosResponseDto,
} from '@app/common';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { AuthenticatedRequest } from '../auth/interfaces/auth-request.interface';

@Controller('photos')
@UseGuards(JwtGuard)
export class PhotosController {
  private readonly client = new MicroserviceClient();

  constructor(
    @Inject('USER_SERVICE') private readonly userService: ClientProxy,
  ) {}

  @Post()
  async createPhoto(
    @Req() req: AuthenticatedRequest,
    @Body() createPhotoDto: CreatePhotoDto,
  ): Promise<BaseResponseDto<PhotoResponseDto>> {
    const userId = req.user.sub;

    return this.client.sendAndWrap<PhotoResponseDto>(
      this.userService,
      { cmd: 'create_photo' },
      { userId, createPhotoDto },
      { operation: 'create photo' },
    );
  }

  @Get('user/:userId')
  async getUserPhotos(
    @Req() req: AuthenticatedRequest,
    @Param('userId') userId: string,
  ): Promise<BaseResponseDto<UserPhotosResponseDto>> {
    const viewerId = req.user.sub;

    return this.client.sendAndWrap<UserPhotosResponseDto>(
      this.userService,
      { cmd: 'get_user_photos' },
      { userId, viewerId },
      { operation: 'get user photos' },
    );
  }

  @Delete(':photoId')
  async deletePhoto(
    @Req() req: AuthenticatedRequest,
    @Param('photoId') photoId: string,
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    const userId = req.user.sub;

    return this.client.sendAndWrap<{ success: boolean }>(
      this.userService,
      { cmd: 'delete_photo' },
      { photoId, userId },
      { operation: 'delete photo' },
    );
  }

  @Put(':photoId/order')
  async updatePhotoOrder(
    @Req() req: AuthenticatedRequest,
    @Param('photoId') photoId: string,
    @Body() updatePhotoOrderDto: UpdatePhotoOrderDto,
  ): Promise<BaseResponseDto<PhotoResponseDto>> {
    const userId = req.user.sub;

    return this.client.sendAndWrap<PhotoResponseDto>(
      this.userService,
      { cmd: 'update_photo_order' },
      { photoId, userId, order: updatePhotoOrderDto.order },
      { operation: 'update photo order' },
    );
  }

  @Post('album/private-access/request')
  async requestPrivateAlbumAccess(
    @Req() req: AuthenticatedRequest,
    @Body() dto: RequestPrivateAlbumAccessDto,
  ): Promise<BaseResponseDto<PrivateAlbumAccessRequestResponseDto>> {
    const requesterId = req.user.sub;

    return this.client.sendAndWrap<PrivateAlbumAccessRequestResponseDto>(
      this.userService,
      { cmd: 'request_private_album_access' },
      { requesterId, ownerId: dto.ownerId, message: dto.message },
      { operation: 'request private album access' },
    );
  }

  @Post('album/private-access/respond')
  async respondToAccessRequest(
    @Req() req: AuthenticatedRequest,
    @Body() dto: RespondToAccessRequestDto,
  ): Promise<BaseResponseDto<PrivateAlbumAccessRequestResponseDto>> {
    const ownerId = req.user.sub;

    return this.client.sendAndWrap<PrivateAlbumAccessRequestResponseDto>(
      this.userService,
      { cmd: 'respond_to_access_request' },
      { requestId: dto.requestId, ownerId, approved: dto.approved, duration: dto.duration },
      { operation: 'respond to access request' },
    );
  }

  @Get('album/private-access/requests')
  async getAccessRequests(
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<PrivateAlbumAccessRequestResponseDto[]>> {
    const ownerId = req.user.sub;

    return this.client.sendAndWrap<PrivateAlbumAccessRequestResponseDto[]>(
      this.userService,
      { cmd: 'get_access_requests' },
      { ownerId },
      { operation: 'get access requests' },
    );
  }

  @Get('album/private-access/granted')
  async getGrantedAccesses(
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<PrivateAlbumAccessResponseDto[]>> {
    const ownerId = req.user.sub;

    return this.client.sendAndWrap<PrivateAlbumAccessResponseDto[]>(
      this.userService,
      { cmd: 'get_granted_accesses' },
      { ownerId },
      { operation: 'get granted accesses' },
    );
  }

  @Delete('album/private-access/:accessId')
  async revokeAccess(
    @Req() req: AuthenticatedRequest,
    @Param('accessId') accessId: string,
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    const ownerId = req.user.sub;

    return this.client.sendAndWrap<{ success: boolean }>(
      this.userService,
      { cmd: 'revoke_access' },
      { accessId, ownerId },
      { operation: 'revoke access' },
    );
  }

  @Get('album/access-check/:ownerId')
  async checkAlbumAccess(
    @Req() req: AuthenticatedRequest,
    @Param('ownerId') ownerId: string,
  ): Promise<BaseResponseDto<CheckAlbumAccessResponseDto>> {
    const viewerId = req.user.sub;

    return this.client.sendAndWrap<CheckAlbumAccessResponseDto>(
      this.userService,
      { cmd: 'check_album_access' },
      { viewerId, ownerId },
      { operation: 'check album access' },
    );
  }

  @Get('album/private-access/my-request/:ownerId')
  async getMyAccessRequestStatus(
    @Req() req: AuthenticatedRequest,
    @Param('ownerId') ownerId: string,
  ): Promise<BaseResponseDto<PrivateAlbumAccessRequestResponseDto | null>> {
    const requesterId = req.user.sub;

    return this.client.sendAndWrap<PrivateAlbumAccessRequestResponseDto | null>(
      this.userService,
      { cmd: 'get_my_access_request_status' },
      { requesterId, ownerId },
      { operation: 'get my access request status' },
    );
  }
}
