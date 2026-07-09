import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  AccessDuration,
  CheckAlbumAccessResponseDto,
  CreatePhotoDto,
  PhotoResponseDto,
  PrivateAlbumAccessRequestResponseDto,
  PrivateAlbumAccessResponseDto,
  UserPhotosResponseDto,
} from '@app/common';
import { PhotoService } from './photo.service';
import { AlbumAccessService } from './album-access.service';

@Controller()
export class PhotoController {
  constructor(
    private readonly photoService: PhotoService,
    private readonly albumAccessService: AlbumAccessService,
  ) {}

  @MessagePattern({ cmd: 'create_photo' })
  async createPhoto(
    @Payload() data: { userId: string; createPhotoDto: CreatePhotoDto },
  ): Promise<PhotoResponseDto> {
    console.log('[PhotoController] Received data:', data);
    console.log('[PhotoController] userId:', data.userId);
    console.log('[PhotoController] createPhotoDto:', data.createPhotoDto);
    return this.photoService.createPhoto(data.userId, data.createPhotoDto);
  }

  @MessagePattern({ cmd: 'get_user_photos' })
  async getUserPhotos(
    @Payload() data: { userId: string; viewerId?: string },
  ): Promise<UserPhotosResponseDto> {
    return this.photoService.getUserPhotos(data.userId, data.viewerId);
  }

  @MessagePattern({ cmd: 'delete_photo' })
  async deletePhoto(
    @Payload() data: { photoId: string; userId: string },
  ): Promise<{ success: boolean }> {
    await this.photoService.deletePhoto(data.photoId, data.userId);
    return { success: true };
  }

  @MessagePattern({ cmd: 'update_photo_order' })
  async updatePhotoOrder(
    @Payload() data: { photoId: string; userId: string; order: number },
  ): Promise<PhotoResponseDto> {
    return this.photoService.updatePhotoOrder(
      data.photoId,
      data.userId,
      data.order,
    );
  }

  @MessagePattern({ cmd: 'request_private_album_access' })
  async requestPrivateAlbumAccess(
    @Payload() data: { requesterId: string; ownerId: string; message?: string },
  ): Promise<PrivateAlbumAccessRequestResponseDto> {
    return this.albumAccessService.requestPrivateAlbumAccess(
      data.requesterId,
      data.ownerId,
      data.message,
    );
  }

  @MessagePattern({ cmd: 'respond_to_access_request' })
  async respondToAccessRequest(
    @Payload() data: {
      requestId: string;
      ownerId: string;
      approved: boolean;
      duration?: AccessDuration;
    },
  ): Promise<PrivateAlbumAccessRequestResponseDto> {
    return this.albumAccessService.respondToAccessRequest(
      data.requestId,
      data.ownerId,
      data.approved,
      data.duration,
    );
  }

  @MessagePattern({ cmd: 'get_access_requests' })
  async getAccessRequests(
    @Payload() data: { ownerId: string },
  ): Promise<PrivateAlbumAccessRequestResponseDto[]> {
    return this.albumAccessService.getAccessRequests(data.ownerId);
  }

  @MessagePattern({ cmd: 'get_granted_accesses' })
  async getGrantedAccesses(
    @Payload() data: { ownerId: string },
  ): Promise<PrivateAlbumAccessResponseDto[]> {
    return this.albumAccessService.getGrantedAccesses(data.ownerId);
  }

  @MessagePattern({ cmd: 'revoke_access' })
  async revokeAccess(
    @Payload() data: { accessId: string; ownerId: string },
  ): Promise<{ success: boolean }> {
    await this.albumAccessService.revokeAccess(data.accessId, data.ownerId);
    return { success: true };
  }

  @MessagePattern({ cmd: 'check_album_access' })
  async checkAlbumAccess(
    @Payload() data: { viewerId: string; ownerId: string },
  ): Promise<CheckAlbumAccessResponseDto> {
    return this.albumAccessService.checkAlbumAccess(
      data.viewerId,
      data.ownerId,
    );
  }

  @MessagePattern({ cmd: 'get_my_access_request_status' })
  async getMyAccessRequestStatus(
    @Payload() data: { requesterId: string; ownerId: string },
  ): Promise<PrivateAlbumAccessRequestResponseDto | null> {
    return this.albumAccessService.getMyAccessRequestStatus(
      data.requesterId,
      data.ownerId,
    );
  }
}
