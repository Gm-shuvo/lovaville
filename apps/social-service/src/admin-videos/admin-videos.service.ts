import {
  AdminVideoListResponseDto,
  AdminVideoResponseDto,
  AdminVideoStatusDto,
  CreateAdminVideoDto,
  GetAdminVideosDto,
  PublishAdminVideoDto,
  UpdateAdminVideoDto,
  UserRole,
} from '@app/common';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { AdminVideo, AdminVideoStatus, Prisma } from '../generated/prisma';

interface AdminActionContext {
  userId: string;
  roles: UserRole[];
}

@Injectable()
export class AdminVideosService {
  constructor(private readonly prisma: PrismaService) {}

  private ensureManagerRole(roles: UserRole[]): void {
    if (!roles?.includes(UserRole.ADMIN) && !roles?.includes(UserRole.MODERATOR)) {
      throw new ForbiddenException('Only admin or moderator can manage videos');
    }
  }

  private validateCreatePayload(dto: CreateAdminVideoDto): void {
    const allowedMimeTypes = new Set(['video/mp4', 'video/webm']);
    if (!allowedMimeTypes.has(dto.mimeType)) {
      throw new BadRequestException('Only MP4 and WebM videos are supported');
    }

    if (dto.videoSizeBytes > 100 * 1024 * 1024) {
      throw new BadRequestException('Video file size must be 100MB or less');
    }

    if (dto.videoDurationSec > 60) {
      throw new BadRequestException('Video duration must be 60 seconds or less');
    }

    if (dto.videoWidth <= 0 || dto.videoHeight <= 0) {
      throw new BadRequestException('Invalid video dimensions');
    }

    if (dto.videoWidth >= dto.videoHeight) {
      throw new BadRequestException('Video must be vertical (9:16 preferred)');
    }

    if (dto.videoAspectRatio < 0.55 || dto.videoAspectRatio > 0.57) {
      throw new BadRequestException('Video aspect ratio must be approximately 9:16');
    }
  }

  private mapVideo(video: AdminVideo): AdminVideoResponseDto {
    return {
      id: video.id,
      title: video.title,
      description: video.description ?? undefined,
      videoUrl: video.videoUrl,
      videoFileKey: video.videoFileKey,
      thumbnailUrl: video.thumbnailUrl ?? undefined,
      thumbnailFileKey: video.thumbnailFileKey ?? undefined,
      status: video.status as AdminVideoStatusDto,
      publishedAt: video.publishedAt ?? undefined,
      createdBy: video.createdBy,
      createdAt: video.createdAt,
      updatedAt: video.updatedAt,
      mimeType: video.mimeType,
      videoDurationSec: video.videoDurationSec,
      videoWidth: video.videoWidth,
      videoHeight: video.videoHeight,
      videoAspectRatio: video.videoAspectRatio,
      videoSizeBytes: video.videoSizeBytes,
    };
  }

  async create(dto: CreateAdminVideoDto, ctx: AdminActionContext): Promise<AdminVideoResponseDto> {
    this.ensureManagerRole(ctx.roles);
    this.validateCreatePayload(dto);

    const shouldPublish = dto.status === AdminVideoStatusDto.PUBLISHED;
    const publishedAt = shouldPublish ? (dto.publishedAt ?? new Date()) : null;

    const video = await this.prisma.adminVideo.create({
      data: {
        title: dto.title,
        description: dto.description,
        videoUrl: dto.videoUrl,
        videoFileKey: dto.videoFileKey,
        thumbnailUrl: dto.thumbnailUrl,
        thumbnailFileKey: dto.thumbnailFileKey,
        status: shouldPublish ? AdminVideoStatus.PUBLISHED : AdminVideoStatus.DRAFT,
        publishedAt,
        createdBy: ctx.userId,
        mimeType: dto.mimeType,
        videoDurationSec: dto.videoDurationSec,
        videoWidth: dto.videoWidth,
        videoHeight: dto.videoHeight,
        videoAspectRatio: dto.videoAspectRatio,
        videoSizeBytes: dto.videoSizeBytes,
      },
    });

    return this.mapVideo(video);
  }

  async list(dto: GetAdminVideosDto, ctx: AdminActionContext): Promise<AdminVideoListResponseDto> {
    this.ensureManagerRole(ctx.roles);

    const limit = Math.min(Math.max(dto.limit ?? 20, 1), 50);
    let cursorCreatedAt: Date | null = null;

    if (dto.cursor) {
      const cursorVideo = await this.prisma.adminVideo.findUnique({
        where: { id: dto.cursor },
        select: { createdAt: true },
      });
      cursorCreatedAt = cursorVideo?.createdAt ?? null;
    }

    const where: Prisma.AdminVideoWhereInput = {
      ...(dto.status ? { status: dto.status as unknown as AdminVideoStatus } : {}),
      ...(cursorCreatedAt
        ? {
            OR: [
              { createdAt: { lt: cursorCreatedAt } },
              { createdAt: cursorCreatedAt, id: { lt: dto.cursor } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.adminVideo.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
    });

    const hasMore = rows.length > limit;
    const slice = hasMore ? rows.slice(0, limit) : rows;

    return {
      data: slice.map(row => this.mapVideo(row)),
      hasMore,
      nextCursor: hasMore ? slice[slice.length - 1].id : undefined,
    };
  }

  async listPublished(dto: GetAdminVideosDto): Promise<AdminVideoListResponseDto> {
    const limit = Math.min(Math.max(dto.limit ?? 10, 1), 50);
    const now = new Date();

    let cursorVideo: Pick<AdminVideo, 'id' | 'publishedAt'> | null = null;
    if (dto.cursor) {
      cursorVideo = await this.prisma.adminVideo.findUnique({
        where: { id: dto.cursor },
        select: { id: true, publishedAt: true },
      });
    }

    const where: Prisma.AdminVideoWhereInput = {
      status: AdminVideoStatus.PUBLISHED,
      publishedAt: { lte: now },
      ...(cursorVideo?.publishedAt
        ? {
            OR: [
              { publishedAt: { lt: cursorVideo.publishedAt } },
              { publishedAt: cursorVideo.publishedAt, id: { lt: cursorVideo.id } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.adminVideo.findMany({
      where,
      orderBy: [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
    });

    const hasMore = rows.length > limit;
    const slice = hasMore ? rows.slice(0, limit) : rows;

    return {
      data: slice.map(row => this.mapVideo(row)),
      hasMore,
      nextCursor: hasMore ? slice[slice.length - 1].id : undefined,
    };
  }

  async getOne(id: string, ctx: AdminActionContext): Promise<AdminVideoResponseDto> {
    this.ensureManagerRole(ctx.roles);
    const video = await this.prisma.adminVideo.findUnique({ where: { id } });
    if (!video) {
      throw new NotFoundException('Video not found');
    }
    return this.mapVideo(video);
  }

  async update(id: string, dto: UpdateAdminVideoDto, ctx: AdminActionContext): Promise<AdminVideoResponseDto> {
    this.ensureManagerRole(ctx.roles);

    const existing = await this.prisma.adminVideo.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Video not found');
    }

    const targetStatus = dto.status
      ? (dto.status as unknown as AdminVideoStatus)
      : existing.status;

    const targetPublishedAt =
      targetStatus === AdminVideoStatus.PUBLISHED
        ? (dto.publishedAt ?? existing.publishedAt ?? new Date())
        : null;

    const video = await this.prisma.adminVideo.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        thumbnailUrl: dto.thumbnailUrl,
        thumbnailFileKey: dto.thumbnailFileKey,
        status: targetStatus,
        publishedAt: targetPublishedAt,
      },
    });

    return this.mapVideo(video);
  }

  async publish(
    id: string,
    dto: PublishAdminVideoDto,
    ctx: AdminActionContext,
  ): Promise<AdminVideoResponseDto> {
    this.ensureManagerRole(ctx.roles);

    const existing = await this.prisma.adminVideo.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Video not found');
    }

    const video = await this.prisma.adminVideo.update({
      where: { id },
      data: {
        status: AdminVideoStatus.PUBLISHED,
        publishedAt: dto.publishedAt ?? new Date(),
      },
    });

    return this.mapVideo(video);
  }

  async unpublish(
    id: string,
    ctx: AdminActionContext,
  ): Promise<AdminVideoResponseDto> {
    this.ensureManagerRole(ctx.roles);

    const existing = await this.prisma.adminVideo.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Video not found');
    }

    const video = await this.prisma.adminVideo.update({
      where: { id },
      data: {
        status: AdminVideoStatus.DRAFT,
        publishedAt: null,
      },
    });

    return this.mapVideo(video);
  }

  async delete(
    id: string,
    ctx: AdminActionContext,
  ): Promise<{ message: string }> {
    this.ensureManagerRole(ctx.roles);

    const existing = await this.prisma.adminVideo.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Video not found');
    }

    await this.prisma.adminVideo.delete({ where: { id } });
    return { message: 'Video deleted successfully' };
  }
}
