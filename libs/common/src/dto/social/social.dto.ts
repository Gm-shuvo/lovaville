export enum RelationshipRequestStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  CANCELLED = 'CANCELLED',
}

export enum RelationshipType {
  FOLLOW = 'FOLLOW',
  FRIEND = 'FRIEND',
  BLOCK = 'BLOCK',
}

export class UserWithRelationshipDto {
  id!: string;
  slug?: string;
  nickname?: string;
  firstName!: string;
  lastName!: string;
  email!: string;
  profilePictureUrl?: string;
  relationshipType!: RelationshipType;
  relationshipStatus!: RelationshipRequestStatus;
  relationshipDate!: Date;
}
