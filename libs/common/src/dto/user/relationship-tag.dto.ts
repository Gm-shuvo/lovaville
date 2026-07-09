import { IsNotEmpty, IsUUID } from 'class-validator';

// Enum matching Prisma schema
export enum RelationshipTagStatusDto {
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

// Create relationship tag
export class CreateRelationshipTagDto {
  @IsUUID()
  @IsNotEmpty()
  partnerUserId!: string;
}

// Approve relationship tag
export class ApproveRelationshipTagDto {
  @IsUUID()
  @IsNotEmpty()
  tagId!: string;
}

// Reject relationship tag
export class RejectRelationshipTagDto {
  @IsUUID()
  @IsNotEmpty()
  tagId!: string;
}

// Partner user info
export interface PartnerUserDto {
  id: string;
  nickname: string;
  email: string;
  slug: string;
  profile?: {
    profilePictureUrl?: string;
  } | null;
}

// Response DTOs
export class RelationshipTagDto {
  id!: string;
  userId!: string;
  partnerUserId!: string;
  status!: RelationshipTagStatusDto;
  createdAt!: Date;
  respondedAt?: Date | null;
  partner?: PartnerUserDto;
}

export class RelationshipTagResponseDto {
  success!: boolean;
  message!: string;
  tag?: RelationshipTagDto;
}

export class PendingRelationshipTagsResponseDto {
  success!: boolean;
  tags!: RelationshipTagDto[];
}
