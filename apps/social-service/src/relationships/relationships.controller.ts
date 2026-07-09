import { SOCIAL_PATTERNS } from '@app/microservices';
import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { FollowUserDto } from './dto/follow-user.dto';
import {
  AcceptFriendRequestDto,
  CancelFriendRequestDto,
  DeclineFriendRequestDto,
  UnfriendUserDto,
} from './dto/friend-request-action.dto';
import {
  FriendRequestResponseDto,
  FriendSuggestionsResponseDto,
  RelationshipResponseDto,
  RelationshipStatusResponseDto,
  SocialStatsResponseDto,
  UserWithRelationshipDto,
} from './dto/relationship-response.dto';
import { SendFriendRequestDto } from './dto/send-friend-request.dto';
import { RelationshipsService } from './relationships.service';

/**
 * Relationships Controller for Social Microservice
 *
 * This controller handles all social relationship message patterns.
 * Global exception filter and response interceptor ensure consistent
 * response format across all endpoints.
 *
 * All responses will be automatically wrapped in BaseResponseDto format:
 * {
 *   success: boolean,
 *   data: T,
 *   message?: string,
 *   error?: string
 * }
 */
@Controller()
export class RelationshipsController {
  private readonly logger = new Logger(RelationshipsController.name);

  constructor(private readonly relationshipsService: RelationshipsService) {}

  @MessagePattern(SOCIAL_PATTERNS.SEND_FRIEND_REQUEST)
  async sendFriendRequest(
    @Payload() dto: SendFriendRequestDto,
  ): Promise<RelationshipResponseDto> {
    this.logger.log('Sending friend request', dto);
    return await this.relationshipsService.sendFriendRequest(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.ACCEPT_FRIEND_REQUEST)
  async acceptFriendRequest(
    @Payload() dto: AcceptFriendRequestDto,
  ): Promise<RelationshipResponseDto> {
    this.logger.log('Accepting friend request', dto);
    return await this.relationshipsService.acceptFriendRequest(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.DECLINE_FRIEND_REQUEST)
  async declineFriendRequest(
    @Payload() dto: DeclineFriendRequestDto,
  ): Promise<RelationshipResponseDto> {
    this.logger.log('Declining friend request', dto);
    return await this.relationshipsService.declineFriendRequest(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.CANCEL_FRIEND_REQUEST)
  async cancelFriendRequest(
    @Payload() dto: CancelFriendRequestDto,
  ): Promise<{ message: string }> {
    this.logger.log('Canceling friend request', dto);
    return await this.relationshipsService.cancelFriendRequest(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.FOLLOW_USER)
  async followUser(
    @Payload() dto: FollowUserDto,
  ): Promise<RelationshipResponseDto> {
    this.logger.log('Following user', dto);
    return await this.relationshipsService.followUser(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.UNFOLLOW_USER)
  async unfollowUser(
    @Payload() dto: FollowUserDto,
  ): Promise<{ message: string }> {
    this.logger.log('Unfollowing user', dto);
    return await this.relationshipsService.unfollowUser(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.UNFRIEND_USER)
  async unfriendUser(
    @Payload() dto: UnfriendUserDto,
  ): Promise<{ message: string }> {
    this.logger.log('Unfriending user', dto);
    return await this.relationshipsService.unfriendUser(dto);
  }

  @MessagePattern(SOCIAL_PATTERNS.GET_FRIENDS)
  async getFriends(
    @Payload() userId: string,
  ): Promise<UserWithRelationshipDto[]> {
    this.logger.log('Getting friends', { userId });
    return await this.relationshipsService.getFriends(userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.GET_FOLLOWERS)
  async getFollowers(
    @Payload() userId: string,
  ): Promise<UserWithRelationshipDto[]> {
    this.logger.log('Getting followers', { userId });
    return await this.relationshipsService.getFollowers(userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.GET_FOLLOWING)
  async getFollowing(
    @Payload() userId: string,
  ): Promise<UserWithRelationshipDto[]> {
    this.logger.log('Getting following', { userId });
    return await this.relationshipsService.getFollowing(userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.GET_SENT_FRIEND_REQUESTS)
  async getSentFriendRequests(
    @Payload() userId: string,
  ): Promise<FriendRequestResponseDto[]> {
    this.logger.log('Getting sent friend requests', { userId });
    return await this.relationshipsService.getSentFriendRequests(userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.GET_RECEIVED_FRIEND_REQUESTS)
  async getReceivedFriendRequests(
    @Payload() userId: string,
  ): Promise<FriendRequestResponseDto[]> {
    this.logger.log('Getting received friend requests', { userId });
    return await this.relationshipsService.getReceivedFriendRequests(userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.GET_SOCIAL_STATS)
  async getSocialStats(
    @Payload() userId: string,
  ): Promise<SocialStatsResponseDto> {
    this.logger.log('Getting social stats', { userId });
    return await this.relationshipsService.getSocialStats(userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.GET_FRIEND_SUGGESTIONS)
  async getFriendSuggestions(
    @Payload() userId: string,
  ): Promise<FriendSuggestionsResponseDto> {
    this.logger.log('Getting friend suggestions', { userId });
    return await this.relationshipsService.getFriendSuggestions(userId);
  }

  @MessagePattern(SOCIAL_PATTERNS.GET_RELATIONSHIP_STATUS)
  async getRelationshipStatus(
    @Payload() payload: { userId: string; targetUserId: string },
  ): Promise<RelationshipStatusResponseDto> {
    this.logger.log('Getting relationship status', payload);
    return await this.relationshipsService.getRelationshipStatus(
      payload.userId,
      payload.targetUserId,
    );
  }
}
