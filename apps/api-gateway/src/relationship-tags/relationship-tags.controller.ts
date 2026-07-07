import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  ApproveRelationshipTagDto,
  CreateRelationshipTagDto,
  RejectRelationshipTagDto,
  RelationshipTagDto,
  RelationshipTagResponseDto,
} from '@app/common';
import { RELATIONSHIP_TAG_PATTERNS } from '@app/microservices';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { AuthenticatedRequest } from '../auth/interfaces/auth-request.interface';
import { lastValueFrom } from 'rxjs';

@Controller('relationship-tags')
@UseGuards(JwtGuard)
export class RelationshipTagsController {
  constructor(
    @Inject('USER_SERVICE') private readonly userServiceClient: ClientProxy,
  ) {}

  @Post()
  async createTag(
    @Req() req: AuthenticatedRequest,
    @Body() dto: CreateRelationshipTagDto,
  ): Promise<RelationshipTagResponseDto> {
    const userId = req.user.sub;
    return await lastValueFrom(
      this.userServiceClient.send(RELATIONSHIP_TAG_PATTERNS.TAG_CREATE, {
        ...dto,
        userId,
      }),
    );
  }

  @Patch(':tagId/approve')
  async approveTag(
    @Req() req: AuthenticatedRequest,
    @Param('tagId') tagId: string,
  ): Promise<RelationshipTagResponseDto> {
    const userId = req.user.sub;
    const dto: ApproveRelationshipTagDto = { tagId };
    return await lastValueFrom(
      this.userServiceClient.send(RELATIONSHIP_TAG_PATTERNS.TAG_APPROVE, {
        ...dto,
        userId,
      }),
    );
  }

  @Patch(':tagId/reject')
  async rejectTag(
    @Req() req: AuthenticatedRequest,
    @Param('tagId') tagId: string,
  ): Promise<RelationshipTagResponseDto> {
    const userId = req.user.sub;
    const dto: RejectRelationshipTagDto = { tagId };
    return await lastValueFrom(
      this.userServiceClient.send(RELATIONSHIP_TAG_PATTERNS.TAG_REJECT, {
        ...dto,
        userId,
      }),
    );
  }

  @Delete(':tagId')
  async deleteTag(
    @Req() req: AuthenticatedRequest,
    @Param('tagId') tagId: string,
  ): Promise<RelationshipTagResponseDto> {
    const userId = req.user.sub;
    return await lastValueFrom(
      this.userServiceClient.send(RELATIONSHIP_TAG_PATTERNS.TAG_DELETE, {
        tagId,
        userId,
      }),
    );
  }

  @Get('pending')
  async getPendingTags(@Req() req: AuthenticatedRequest): Promise<RelationshipTagDto[]> {
    const userId = req.user.sub;
    return await lastValueFrom(
      this.userServiceClient.send(RELATIONSHIP_TAG_PATTERNS.TAG_GET_PENDING, {
        userId,
      }),
    );
  }

  @Get('approved')
  async getApprovedTag(
    @Req() req: AuthenticatedRequest,
  ): Promise<RelationshipTagDto | null> {
    const userId = req.user.sub;
    return await lastValueFrom(
      this.userServiceClient.send(RELATIONSHIP_TAG_PATTERNS.TAG_GET_APPROVED, {
        userId,
      }),
    );
  }

  @Get('my-pending')
  async getMyPendingTag(
    @Req() req: AuthenticatedRequest,
  ): Promise<RelationshipTagDto | null> {
    const userId = req.user.sub;
    return await lastValueFrom(
      this.userServiceClient.send(
        RELATIONSHIP_TAG_PATTERNS.TAG_GET_MY_PENDING,
        {
          userId,
        },
      ),
    );
  }

  @Get('user/:userId/approved')
  async getUserApprovedTag(
    @Param('userId') userId: string,
  ): Promise<RelationshipTagDto | null> {
    return await lastValueFrom(
      this.userServiceClient.send(RELATIONSHIP_TAG_PATTERNS.TAG_GET_APPROVED, {
        userId,
      }),
    );
  }
}
