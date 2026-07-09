import {
  AdminVideoListResponseDto,
  AdminVideoResponseDto,
  BaseResponseDto,
  CreateAdminVideoDto,
  GetAdminVideosDto,
  MicroserviceClient,
  PublishAdminVideoDto,
  UpdateAdminVideoDto,
  UserRole,
} from '@app/common';
import { MICROSERVICE_TOKENS, SOCIAL_PATTERNS } from '@app/microservices';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequiresAuth } from '../auth/decorators/requiresAuth.decorator';
import { RequireRoles } from '../auth/decorators/roles.decorator';

@Controller('admin-videos')
@RequiresAuth()
export class AdminVideosController {
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    @Inject(MICROSERVICE_TOKENS.SOCIAL_SERVICE)
    private readonly socialService: ClientProxy,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async create(
    @Body() dto: CreateAdminVideoDto,
    @CurrentUser('sub') userId: string,
    @CurrentUser('roles') roles: UserRole[],
  ): Promise<BaseResponseDto<AdminVideoResponseDto>> {
    return await this.microserviceClient.sendAndWrap<AdminVideoResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.ADMIN_VIDEO_CREATE,
      { dto, userId, roles },
      { operation: 'create admin video' },
    );
  }

  @Get('published')
  @HttpCode(HttpStatus.OK)
  async listPublished(
    @Query() dto: GetAdminVideosDto,
  ): Promise<BaseResponseDto<AdminVideoListResponseDto>> {
    return await this.microserviceClient.sendAndWrap<AdminVideoListResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.ADMIN_VIDEO_LIST_PUBLISHED,
      dto,
      { operation: 'list published admin videos' },
    );
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async list(
    @Query() dto: GetAdminVideosDto,
    @CurrentUser('sub') userId: string,
    @CurrentUser('roles') roles: UserRole[],
  ): Promise<BaseResponseDto<AdminVideoListResponseDto>> {
    return await this.microserviceClient.sendAndWrap<AdminVideoListResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.ADMIN_VIDEO_LIST,
      { dto, userId, roles },
      { operation: 'list admin videos' },
    );
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async getOne(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('roles') roles: UserRole[],
  ): Promise<BaseResponseDto<AdminVideoResponseDto>> {
    return await this.microserviceClient.sendAndWrap<AdminVideoResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.ADMIN_VIDEO_GET,
      { id, userId, roles },
      { operation: 'get admin video' },
    );
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateAdminVideoDto,
    @CurrentUser('sub') userId: string,
    @CurrentUser('roles') roles: UserRole[],
  ): Promise<BaseResponseDto<AdminVideoResponseDto>> {
    return await this.microserviceClient.sendAndWrap<AdminVideoResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.ADMIN_VIDEO_UPDATE,
      { id, dto, userId, roles },
      { operation: 'update admin video' },
    );
  }

  @Patch(':id/publish')
  @HttpCode(HttpStatus.OK)
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async publish(
    @Param('id') id: string,
    @Body() dto: PublishAdminVideoDto,
    @CurrentUser('sub') userId: string,
    @CurrentUser('roles') roles: UserRole[],
  ): Promise<BaseResponseDto<AdminVideoResponseDto>> {
    return await this.microserviceClient.sendAndWrap<AdminVideoResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.ADMIN_VIDEO_PUBLISH,
      { id, dto, userId, roles },
      { operation: 'publish admin video' },
    );
  }

  @Patch(':id/unpublish')
  @HttpCode(HttpStatus.OK)
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async unpublish(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('roles') roles: UserRole[],
  ): Promise<BaseResponseDto<AdminVideoResponseDto>> {
    return await this.microserviceClient.sendAndWrap<AdminVideoResponseDto>(
      this.socialService,
      SOCIAL_PATTERNS.ADMIN_VIDEO_UNPUBLISH,
      { id, userId, roles },
      { operation: 'unpublish admin video' },
    );
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  @RequireRoles(UserRole.ADMIN, UserRole.MODERATOR)
  async delete(
    @Param('id') id: string,
    @CurrentUser('sub') userId: string,
    @CurrentUser('roles') roles: UserRole[],
  ): Promise<BaseResponseDto<{ message: string }>> {
    return await this.microserviceClient.sendAndWrap<{ message: string }>(
      this.socialService,
      SOCIAL_PATTERNS.ADMIN_VIDEO_DELETE,
      { id, userId, roles },
      { operation: 'delete admin video' },
    );
  }
}
