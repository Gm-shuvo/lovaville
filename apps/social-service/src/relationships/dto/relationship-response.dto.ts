import { RelationshipStatus, RelationshipType } from '../../generated/prisma';

export interface FriendRequestMetadata {
  message?: string;
}

export class RelationshipResponseDto {
  id!: string;
  fromUserId!: string;
  toUserId!: string;
  type!: RelationshipType;
  status!: RelationshipStatus;
  metadata?: unknown;
  createdAt!: Date;
  updatedAt!: Date;
}

export class RelationshipStatusResponseDto {
  userId!: string;
  isFollowing!: boolean;
  isFollowedBy!: boolean;
  isFriend!: boolean;
  friendshipDate?: Date;
  followDate?: Date;
  hasPendingFriendRequest!: boolean;
  canSendFriendRequest!: boolean;
}

export class UserWithRelationshipDto {
  id!: string;
  slug?: string;
  nickname!: string;
  email!: string;
  profilePictureUrl?: string;
  relationshipType!: RelationshipType;
  relationshipStatus!: RelationshipStatus;
  relationshipDate!: Date;
}

export class SocialStatsResponseDto {
  userId!: string;
  friendsCount!: number;
  followersCount!: number;
  followingCount!: number;
  updatedAt!: Date;
}

export class FriendRequestResponseDto {
  id!: string;
  fromUserId!: string;
  toUserId!: string;
  status!: RelationshipStatus;
  message?: string;
  createdAt!: Date;

  // Include user details when needed
  fromUser?: {
    id: string;
    slug?: string;
    nickname: string;
    email: string;
    profilePictureUrl?: string;
  };

  toUser?: {
    id: string;
    slug?: string;
    nickname: string;
    email: string;
    profilePictureUrl?: string;
  };
}

export class FriendSuggestionDto {
  id!: string;
  nickname!: string;
  email!: string;
  profilePictureUrl?: string;
  mutualFriendsCount!: number;
  suggestionScore!: number;
  suggestionReasons!: string[];
  location?: string;
}

export class FriendSuggestionsResponseDto {
  suggestions!: FriendSuggestionDto[];
  totalCount!: number;
  lastUpdated!: Date;
}
