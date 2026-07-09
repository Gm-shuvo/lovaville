import {
  CreateAdminVideoDto,
  GetAdminVideosDto,
  PublishAdminVideoDto,
  UpdateAdminVideoDto,
  UserRole,
} from '@app/common';
import { SOCIAL_PATTERNS } from '@app/microservices';
import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AdminVideosService } from './admin-videos.service';

interface AdminPayloadContext {
  userId: string;
  roles: UserRole[];
}

@Controller()
export class AdminVideosController {
  constructor(private readonly adminVideosService: AdminVideosService) {}

  @MessagePattern(SOCIAL_PATTERNS.ADMIN_VIDEO_CREATE)
  async create(
    @Payload()
    payload: { dto: CreateAdminVideoDto } & AdminPayloadContext,
  ) {
    return await this.adminVideosService.create(payload.dto, {
      userId: payload.userId,
      roles: payload.roles,
    });
  }

  @MessagePattern(SOCIAL_PATTERNS.ADMIN_VIDEO_LIST)
  async list(
    @Payload()
    payload: { dto: GetAdminVideosDto } & AdminPayloadContext,
  ) {
    return await this.adminVideosService.list(payload.dto, {
      userId: payload.userId,
      roles: payload.roles,
    });
  }

  @MessagePattern(SOCIAL_PATTERNS.ADMIN_VIDEO_LIST_PUBLISHED)
  async listPublished(@Payload() dto: GetAdminVideosDto) {
    return await this.adminVideosService.listPublished(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.ADMIN_VIDEO_GET)
  async getOne(
    @Payload()
    payload: { id: string } & AdminPayloadContext,
  ) {
    return await this.adminVideosService.getOne(payload.id, {
      userId: payload.userId,
      roles: payload.roles,
    });
  }

  @MessagePattern(SOCIAL_PATTERNS.ADMIN_VIDEO_UPDATE)
  async update(
    @Payload()
    payload: { id: string; dto: UpdateAdminVideoDto } & AdminPayloadContext,
  ) {
    return await this.adminVideosService.update(payload.id, payload.dto, {
      userId: payload.userId,
      roles: payload.roles,
    });
  }

  @MessagePattern(SOCIAL_PATTERNS.ADMIN_VIDEO_PUBLISH)
  async publish(
    @Payload()
    payload: { id: string; dto: PublishAdminVideoDto } & AdminPayloadContext,
  ) {
    return await this.adminVideosService.publish(payload.id, payload.dto, {
      userId: payload.userId,
      roles: payload.roles,
    });
  }

  @MessagePattern(SOCIAL_PATTERNS.ADMIN_VIDEO_UNPUBLISH)
  async unpublish(
    @Payload()
    payload: { id: string } & AdminPayloadContext,
  ) {
    return await this.adminVideosService.unpublish(payload.id, {
      userId: payload.userId,
      roles: payload.roles,
    });
  }

  @MessagePattern(SOCIAL_PATTERNS.ADMIN_VIDEO_DELETE)
  async delete(
    @Payload()
    payload: { id: string } & AdminPayloadContext,
  ) {
    return await this.adminVideosService.delete(payload.id, {
      userId: payload.userId,
      roles: payload.roles,
    });
  }
}
