import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { RelationshipTagDto, RelationshipTagResponseDto } from '@app/common';
import { RELATIONSHIP_TAG_PATTERNS } from '@app/microservices';
import { RelationshipTagService } from './relationship-tag.service';

@Controller()
export class RelationshipTagController {
  constructor(
    private readonly relationshipTagService: RelationshipTagService,
  ) {}

  @MessagePattern(RELATIONSHIP_TAG_PATTERNS.TAG_CREATE)
  async createTag(
    @Payload() payload: { userId: string; partnerUserId: string },
  ): Promise<RelationshipTagResponseDto> {
    return await this.relationshipTagService.createRelationshipTag(
      payload.userId,
      { partnerUserId: payload.partnerUserId },
    );
  }

  @MessagePattern(RELATIONSHIP_TAG_PATTERNS.TAG_APPROVE)
  async approveTag(
    @Payload() payload: { userId: string; tagId: string },
  ): Promise<RelationshipTagResponseDto> {
    return await this.relationshipTagService.approveRelationshipTag(
      payload.tagId,
      payload.userId,
    );
  }

  @MessagePattern(RELATIONSHIP_TAG_PATTERNS.TAG_REJECT)
  async rejectTag(
    @Payload() payload: { userId: string; tagId: string },
  ): Promise<RelationshipTagResponseDto> {
    return await this.relationshipTagService.rejectRelationshipTag(
      payload.tagId,
      payload.userId,
    );
  }

  @MessagePattern(RELATIONSHIP_TAG_PATTERNS.TAG_DELETE)
  async deleteTag(
    @Payload() payload: { tagId: string; userId: string },
  ): Promise<RelationshipTagResponseDto> {
    return await this.relationshipTagService.deleteRelationshipTag(
      payload.tagId,
      payload.userId,
    );
  }

  @MessagePattern(RELATIONSHIP_TAG_PATTERNS.TAG_GET_PENDING)
  async getPendingTags(
    @Payload() payload: { userId: string },
  ): Promise<RelationshipTagDto[]> {
    return await this.relationshipTagService.getPendingRelationshipTags(
      payload.userId,
    );
  }

  @MessagePattern(RELATIONSHIP_TAG_PATTERNS.TAG_GET_APPROVED)
  async getApprovedTag(
    @Payload() payload: { userId: string },
  ): Promise<RelationshipTagDto | null> {
    return await this.relationshipTagService.getApprovedRelationshipTag(
      payload.userId,
    );
  }

  @MessagePattern(RELATIONSHIP_TAG_PATTERNS.TAG_GET_MY_PENDING)
  async getMyPendingTag(
    @Payload() payload: { userId: string },
  ): Promise<RelationshipTagDto | null> {
    return await this.relationshipTagService.getMyPendingRelationshipTag(
      payload.userId,
    );
  }
}
