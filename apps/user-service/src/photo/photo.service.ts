import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  CreatePhotoDto,
  PhotoAlbumType,
  PhotoResponseDto,
  UserPhotosResponseDto,
} from '@app/common';
import { PrismaService } from '../database/prisma.service';
import { AlbumAccessService } from './album-access.service';
import { Photo } from '../generated/prisma';

@Injectable()
export class PhotoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly albumAccessService: AlbumAccessService,
  ) {}

  private mapPhotoToDto(photo: Photo): PhotoResponseDto {
    return {
      id: photo.id,
      userId: photo.userId,
      url: photo.url,
      order: photo.order,
      albumType: PhotoAlbumType[photo.albumType as keyof typeof PhotoAlbumType],
      createdAt: photo.createdAt,
      updatedAt: photo.updatedAt,
    };
  }

  async createPhoto(
    userId: string,
    createPhotoDto: CreatePhotoDto,
  ): Promise<PhotoResponseDto> {
    console.log('[PhotoService] createPhoto called with:', {
      userId,
      createPhotoDto,
    });

    // Verify that the user has a profile (required by foreign key constraint)
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    console.log('[PhotoService] Profile found:', profile);

    if (!profile) {
      throw new NotFoundException(
        'User profile not found. Please create a profile first.',
      );
    }

    const photo = await this.prisma.photo.create({
      data: {
        userId,
        url: createPhotoDto.url,
        order: createPhotoDto.order ?? 0,
        albumType: createPhotoDto.albumType ?? PhotoAlbumType.PUBLIC,
      },
    });

    return this.mapPhotoToDto(photo);
  }

  async getUserPhotos(
    userId: string,
    viewerId?: string,
  ): Promise<UserPhotosResponseDto> {
    let photos = await this.prisma.photo.findMany({
      where: { userId },
      orderBy: [{ order: 'asc' }, { createdAt: 'desc' }],
    });

    if (!viewerId || viewerId !== userId) {
      const accessCheck = viewerId
        ? await this.albumAccessService.checkAlbumAccess(viewerId, userId)
        : { canViewPublic: true, canViewPrivate: false };

      if (!accessCheck.canViewPrivate) {
        photos = photos.filter((photo) => photo.albumType === 'PUBLIC');
      }
    }

    return {
      photos: photos.map((p) => this.mapPhotoToDto(p)),
      total: photos.length,
    };
  }

  async deletePhoto(photoId: string, userId: string): Promise<void> {
    const photo = await this.prisma.photo.findUnique({
      where: { id: photoId },
    });

    if (!photo) {
      throw new NotFoundException('Photo not found');
    }

    if (photo.userId !== userId) {
      throw new UnauthorizedException('You can only delete your own photos');
    }

    await this.prisma.photo.delete({
      where: { id: photoId },
    });
  }

  async updatePhotoOrder(
    photoId: string,
    userId: string,
    newOrder: number,
  ): Promise<PhotoResponseDto> {
    const photo = await this.prisma.photo.findUnique({
      where: { id: photoId },
    });

    if (!photo) {
      throw new NotFoundException('Photo not found');
    }

    if (photo.userId !== userId) {
      throw new UnauthorizedException('You can only update your own photos');
    }

    const updatedPhoto = await this.prisma.photo.update({
      where: { id: photoId },
      data: { order: newOrder },
    });

    return this.mapPhotoToDto(updatedPhoto);
  }
}
