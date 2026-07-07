import { MicroserviceClient, UserResponseDto } from '@app/common';
import {
  MICROSERVICE_TOKENS,
  NOTIFICATION_PATTERNS,
  USER_PATTERNS,
} from '@app/microservices';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PrismaService } from '../database/prisma.service';
import {
  RelationshipStatus,
  RelationshipType,
  UserRelationship,
} from '../generated/prisma';
import { FollowUserDto } from './dto/follow-user.dto';
import {
  AcceptFriendRequestDto,
  CancelFriendRequestDto,
  DeclineFriendRequestDto,
  UnfriendUserDto,
} from './dto/friend-request-action.dto';
import {
  FriendRequestResponseDto,
  FriendSuggestionDto,
  FriendSuggestionsResponseDto,
  RelationshipResponseDto,
  RelationshipStatusResponseDto,
  SocialStatsResponseDto,
  UserWithRelationshipDto,
} from './dto/relationship-response.dto';
import { SendFriendRequestDto } from './dto/send-friend-request.dto';

// Notification types that match the common notification types
enum NotificationType {
  FRIEND_REQUEST_RECEIVED = 'FRIEND_REQUEST_RECEIVED',
  FRIEND_REQUEST_ACCEPTED = 'FRIEND_REQUEST_ACCEPTED',
  FRIEND_REQUEST_DECLINED = 'FRIEND_REQUEST_DECLINED',
  NEW_FOLLOWER = 'NEW_FOLLOWER',
  PROFILE_VIEWED = 'PROFILE_VIEWED',
  SYSTEM_ANNOUNCEMENT = 'SYSTEM_ANNOUNCEMENT',
  SECURITY_ALERT = 'SECURITY_ALERT',
}

interface CreateNotificationDto {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  sourceUserId?: string;
  sourceType?: string;
  sourceId?: string;
}

@Injectable()
export class RelationshipsService {
  private readonly logger = new Logger(RelationshipsService.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.NOTIFICATION_SERVICE)
    private readonly notificationService: ClientProxy,
  ) {}

  // ============================================================================
  // NOTIFICATION HELPER METHODS
  // ============================================================================

  /**
   * Send a notification via the notification service
   */
  private async sendNotification(
    notificationDto: CreateNotificationDto,
  ): Promise<void> {
    try {
      await this.microserviceClient.sendAndUnwrap(
        this.notificationService,
        NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
        notificationDto,
        { operation: 'send social notification' },
      );

      this.logger.log(
        `📬 Sent ${notificationDto.type} notification to user ${notificationDto.userId} from ${notificationDto.sourceUserId}`,
      );
    } catch (error) {
      this.logger.error(
        `❌ Failed to send notification ${notificationDto.type}:`,
        error instanceof Error ? error.message : String(error),
      );
      // Don't throw error - notifications shouldn't block the main operation
    }
  }

  /**
   * Get user information for notification personalization
   */
  private async getUserInfo(
    userId: string,
  ): Promise<{ name: string; email: string } | null> {
    try {
      const userResponse =
        await this.microserviceClient.sendAndUnwrap<UserResponseDto>(
          this.userService,
          USER_PATTERNS.USER_FIND_BY_ID,
          userId,
          { operation: 'get user for notification' },
        );

      // Use nickname for display (public), fullName is CONFIDENTIAL
      const displayName =
        userResponse.nickname ?? userResponse.email?.split('@')[0] ?? 'Unknown';

      return {
        name: displayName,
        email: userResponse.email ?? '',
      };
    } catch (error) {
      this.logger.error(`Failed to get user info for ${userId}:`, error);
      return null;
    }
  }

  /**
   * Send a friend request
   */
  async sendFriendRequest(
    dto: SendFriendRequestDto,
  ): Promise<RelationshipResponseDto> {
    this.logger.log(
      `Sending friend request from ${dto.fromUserId} to ${dto.toUserId}`,
    );

    // Validate both users exist
    await this.validateUsersExist([dto.fromUserId, dto.toUserId]);

    // Check if users are the same
    if (dto.fromUserId === dto.toUserId) {
      throw new BadRequestException('Cannot send friend request to yourself');
    }

    // Check for existing friend relationship
    const existingFriend = await this.findRelationship(
      dto.fromUserId,
      dto.toUserId,
      RelationshipType.FRIEND,
    );

    if (existingFriend) {
      if (existingFriend.status === RelationshipStatus.PENDING) {
        throw new ConflictException('Friend request already sent');
      }
      if (existingFriend.status === RelationshipStatus.ACCEPTED) {
        throw new ConflictException('Users are already friends');
      }
      // If status is DECLINED, we'll update it to PENDING
    }

    // Create or update friend request (handles DECLINED status)
    const relationship = await this.prisma.userRelationship.upsert({
      where: {
        fromUserId_toUserId_type: {
          fromUserId: dto.fromUserId,
          toUserId: dto.toUserId,
          type: RelationshipType.FRIEND,
        },
      },
      create: {
        fromUserId: dto.fromUserId,
        toUserId: dto.toUserId,
        type: RelationshipType.FRIEND,
        status: RelationshipStatus.PENDING,
        metadata: dto.message ? { message: dto.message } : undefined,
      },
      update: {
        status: RelationshipStatus.PENDING,
        metadata: dto.message ? { message: dto.message } : undefined,
      },
    });

    this.logger.log(`Friend request created with ID: ${relationship.id}`);

    // Send notification to the recipient
    const senderInfo = await this.getUserInfo(dto.fromUserId);
    if (senderInfo) {
      await this.sendNotification({
        userId: dto.toUserId,
        type: NotificationType.FRIEND_REQUEST_RECEIVED,
        title: 'New Friend Request',
        message: `${senderInfo.name} sent you a friend request`,
        data: {
          senderId: dto.fromUserId,
          senderName: senderInfo.name,
          senderEmail: senderInfo.email,
          requestId: relationship.id,
          message: dto.message,
        },
        sourceUserId: dto.fromUserId,
        sourceType: 'friend_request',
        sourceId: relationship.id,
      });
    }

    return this.mapToRelationshipResponse(relationship);
  }

  /**
   * Accept a friend request
   */
  async acceptFriendRequest(
    dto: AcceptFriendRequestDto,
  ): Promise<RelationshipResponseDto> {
    this.logger.log(`Accepting friend request ${dto.requestId}`);

    const relationship = await this.prisma.userRelationship.findUnique({
      where: { id: dto.requestId },
    });

    if (!relationship) {
      throw new NotFoundException('Friend request not found');
    }

    if (relationship.toUserId !== dto.userId) {
      throw new BadRequestException(
        'Only the recipient can accept this request',
      );
    }

    if (relationship.status !== RelationshipStatus.PENDING) {
      throw new ConflictException('Friend request is not pending');
    }

    // Update the friend request to accepted
    const updatedRelationship = await this.prisma.userRelationship.update({
      where: { id: dto.requestId },
      data: { status: RelationshipStatus.ACCEPTED },
    });

    // Create follow relationships in both directions
    await this.createFollowRelationships(
      relationship.fromUserId,
      relationship.toUserId,
    );

    // Update social stats
    await this.updateSocialStats([
      relationship.fromUserId,
      relationship.toUserId,
    ]);

    this.logger.log(`Friend request accepted: ${dto.requestId}`);

    // Send notification to the original requester
    const accepterInfo = await this.getUserInfo(dto.userId);
    if (accepterInfo) {
      await this.sendNotification({
        userId: relationship.fromUserId,
        type: NotificationType.FRIEND_REQUEST_ACCEPTED,
        title: 'Friend Request Accepted',
        message: `${accepterInfo.name} accepted your friend request`,
        data: {
          accepterId: dto.userId,
          accepterName: accepterInfo.name,
          accepterEmail: accepterInfo.email,
          requestId: dto.requestId,
        },
        sourceUserId: dto.userId,
        sourceType: 'friend_request_accepted',
        sourceId: dto.requestId,
      });
    }

    return this.mapToRelationshipResponse(updatedRelationship);
  }

  /**
   * Decline a friend request
   */
  async declineFriendRequest(
    dto: DeclineFriendRequestDto,
  ): Promise<RelationshipResponseDto> {
    this.logger.log(`Declining friend request ${dto.requestId}`);

    const relationship = await this.prisma.userRelationship.findUnique({
      where: { id: dto.requestId },
    });

    if (!relationship) {
      throw new NotFoundException('Friend request not found');
    }

    if (relationship.toUserId !== dto.userId) {
      throw new BadRequestException(
        'Only the recipient can decline this request',
      );
    }

    if (relationship.status !== RelationshipStatus.PENDING) {
      throw new ConflictException('Friend request is not pending');
    }

    // Update the friend request to declined
    const updatedRelationship = await this.prisma.userRelationship.update({
      where: { id: dto.requestId },
      data: { status: RelationshipStatus.DECLINED },
    });

    this.logger.log(`Friend request declined: ${dto.requestId}`);

    // Send notification to the original requester (optional - some apps don't notify on decline)
    const declinerInfo = await this.getUserInfo(dto.userId);
    if (declinerInfo) {
      await this.sendNotification({
        userId: relationship.fromUserId,
        type: NotificationType.FRIEND_REQUEST_DECLINED,
        title: 'Friend Request Declined',
        message: `${declinerInfo.name} declined your friend request`,
        data: {
          declinerId: dto.userId,
          declinerName: declinerInfo.name,
          declinerEmail: declinerInfo.email,
          requestId: dto.requestId,
        },
        sourceUserId: dto.userId,
        sourceType: 'friend_request_declined',
        sourceId: dto.requestId,
      });
    }

    return this.mapToRelationshipResponse(updatedRelationship);
  }

  /**
   * Cancel a friend request (by sender)
   */
  async cancelFriendRequest(
    dto: CancelFriendRequestDto,
  ): Promise<{ message: string }> {
    this.logger.log(`Canceling friend request ${dto.requestId}`);

    const relationship = await this.prisma.userRelationship.findUnique({
      where: { id: dto.requestId },
    });

    if (!relationship) {
      throw new NotFoundException('Friend request not found');
    }

    if (relationship.fromUserId !== dto.userId) {
      throw new BadRequestException('Only the sender can cancel this request');
    }

    if (relationship.status !== RelationshipStatus.PENDING) {
      throw new ConflictException('Friend request is not pending');
    }

    // Delete the friend request
    await this.prisma.userRelationship.delete({
      where: { id: dto.requestId },
    });

    this.logger.log(`Friend request canceled: ${dto.requestId}`);
    return { message: 'Friend request canceled successfully' };
  }

  /**
   * Follow a user
   */
  async followUser(dto: FollowUserDto): Promise<RelationshipResponseDto> {
    this.logger.log(`User ${dto.fromUserId} following ${dto.toUserId}`);

    // Validate both users exist
    await this.validateUsersExist([dto.fromUserId, dto.toUserId]);

    // Check if users are the same
    if (dto.fromUserId === dto.toUserId) {
      throw new BadRequestException('Cannot follow yourself');
    }

    // Check for existing follow relationship
    const existingFollow = await this.findRelationship(
      dto.fromUserId,
      dto.toUserId,
      RelationshipType.FOLLOW,
    );

    if (
      existingFollow &&
      existingFollow.status === RelationshipStatus.ACCEPTED
    ) {
      throw new ConflictException('Already following this user');
    }

    // Create or update follow relationship
    const relationship = await this.prisma.userRelationship.upsert({
      where: {
        fromUserId_toUserId_type: {
          fromUserId: dto.fromUserId,
          toUserId: dto.toUserId,
          type: RelationshipType.FOLLOW,
        },
      },
      create: {
        fromUserId: dto.fromUserId,
        toUserId: dto.toUserId,
        type: RelationshipType.FOLLOW,
        status: RelationshipStatus.ACCEPTED,
      },
      update: {
        status: RelationshipStatus.ACCEPTED,
      },
    });

    // Update social stats
    await this.updateSocialStats([dto.fromUserId, dto.toUserId]);

    this.logger.log(`Follow relationship created`);

    // Send notification to the followed user
    const followerInfo = await this.getUserInfo(dto.fromUserId);
    if (followerInfo) {
      await this.sendNotification({
        userId: dto.toUserId,
        type: NotificationType.NEW_FOLLOWER,
        title: 'New Follower',
        message: `${followerInfo.name} started following you`,
        data: {
          followerId: dto.fromUserId,
          followerName: followerInfo.name,
          followerEmail: followerInfo.email,
          relationshipId: relationship.id,
        },
        sourceUserId: dto.fromUserId,
        sourceType: 'follow',
        sourceId: relationship.id,
      });
    }

    return this.mapToRelationshipResponse(relationship);
  }

  /**
   * Unfollow a user
   */
  async unfollowUser(dto: FollowUserDto): Promise<{ message: string }> {
    this.logger.log(`User ${dto.fromUserId} unfollowing ${dto.toUserId}`);

    // Validate both users exist
    await this.validateUsersExist([dto.fromUserId, dto.toUserId]);

    const relationship = await this.findRelationship(
      dto.fromUserId,
      dto.toUserId,
      RelationshipType.FOLLOW,
    );

    if (!relationship || relationship.status !== RelationshipStatus.ACCEPTED) {
      throw new NotFoundException('Follow relationship not found');
    }

    // Delete the follow relationship
    await this.prisma.userRelationship.delete({
      where: { id: relationship.id },
    });

    // Update social stats
    await this.updateSocialStats([dto.fromUserId, dto.toUserId]);

    this.logger.log(`Unfollow relationship deleted`);
    return { message: 'User unfollowed successfully' };
  }

  async unfriendUser(dto: UnfriendUserDto): Promise<{ message: string }> {
    this.logger.log(`User ${dto.userId} unfriending ${dto.friendId}`);

    await this.validateUsersExist([dto.userId, dto.friendId]);

    const friendship = await this.prisma.userRelationship.findFirst({
      where: {
        OR: [
          {
            fromUserId: dto.userId,
            toUserId: dto.friendId,
            type: RelationshipType.FRIEND,
            status: RelationshipStatus.ACCEPTED,
          },
          {
            fromUserId: dto.friendId,
            toUserId: dto.userId,
            type: RelationshipType.FRIEND,
            status: RelationshipStatus.ACCEPTED,
          },
        ],
      },
    });

    if (!friendship) {
      throw new NotFoundException('Friendship not found');
    }

    await this.prisma.userRelationship.delete({
      where: { id: friendship.id },
    });

    const followRelationships = await this.prisma.userRelationship.findMany({
      where: {
        OR: [
          {
            fromUserId: dto.userId,
            toUserId: dto.friendId,
            type: RelationshipType.FOLLOW,
          },
          {
            fromUserId: dto.friendId,
            toUserId: dto.userId,
            type: RelationshipType.FOLLOW,
          },
        ],
      },
    });

    if (followRelationships.length > 0) {
      await this.prisma.userRelationship.deleteMany({
        where: {
          id: {
            in: followRelationships.map(r => r.id),
          },
        },
      });
    }

    await this.updateSocialStats([dto.userId, dto.friendId]);

    this.logger.log(`Friendship removed successfully`);
    return { message: 'Friend removed successfully' };
  }

  /**
   * Get user's friends list
   */
  async getFriends(userId: string): Promise<UserWithRelationshipDto[]> {
    this.logger.log(`Getting friends for user ${userId}`);

    // Validate user exists
    await this.validateUsersExist([userId]);

    const friendships = await this.prisma.userRelationship.findMany({
      where: {
        OR: [
          {
            fromUserId: userId,
            type: RelationshipType.FRIEND,
            status: RelationshipStatus.ACCEPTED,
          },
          {
            toUserId: userId,
            type: RelationshipType.FRIEND,
            status: RelationshipStatus.ACCEPTED,
          },
        ],
      },
    });

    // Extract friend user IDs
    const friendUserIds = friendships.map((friendship) =>
      friendship.fromUserId === userId
        ? friendship.toUserId
        : friendship.fromUserId,
    );

    // Bulk fetch user details
    const users = await this.bulkFetchUsers(friendUserIds);
    const userMap = new Map(users.map((user) => [user.id, user]));

    // Combine relationship data with user details
    const friends: UserWithRelationshipDto[] = [];
    for (const friendship of friendships) {
      const friendUserId =
        friendship.fromUserId === userId
          ? friendship.toUserId
          : friendship.fromUserId;

      const user = userMap.get(friendUserId);
      if (user) {
        friends.push({
          id: user.id,
          slug: user.slug,
          nickname: user.nickname ?? user.email?.split('@')[0] ?? 'Unknown',
          email: user.email ?? '',
          profilePictureUrl: user.profile?.profilePictureUrl,
          relationshipType: RelationshipType.FRIEND,
          relationshipStatus: RelationshipStatus.ACCEPTED,
          relationshipDate: friendship.createdAt,
        });
      }
    }

    this.logger.log(`Found ${friends.length} friends for user ${userId}`);
    return friends;
  }

  /**
   * Get user's followers list
   */
  async getFollowers(userId: string): Promise<UserWithRelationshipDto[]> {
    this.logger.log(`Getting followers for user ${userId}`);

    // Validate user exists
    await this.validateUsersExist([userId]);

    const followRelationships = await this.prisma.userRelationship.findMany({
      where: {
        toUserId: userId,
        type: RelationshipType.FOLLOW,
        status: RelationshipStatus.ACCEPTED,
      },
    });

    // Extract follower user IDs
    const followerUserIds = followRelationships.map((rel) => rel.fromUserId);

    // Bulk fetch user details
    const users = await this.bulkFetchUsers(followerUserIds);
    const userMap = new Map(users.map((user) => [user.id, user]));

    // Combine relationship data with user details
    const followers: UserWithRelationshipDto[] = [];
    for (const relationship of followRelationships) {
      const user = userMap.get(relationship.fromUserId);
      if (user) {
        followers.push({
          id: user.id,
          slug: user.slug,
          nickname: user.nickname ?? user.email?.split('@')[0] ?? 'Unknown',
          email: user.email ?? '',
          profilePictureUrl: user.profile?.profilePictureUrl,
          relationshipType: RelationshipType.FOLLOW,
          relationshipStatus: RelationshipStatus.ACCEPTED,
          relationshipDate: relationship.createdAt,
        });
      }
    }

    this.logger.log(`Found ${followers.length} followers for user ${userId}`);
    return followers;
  }

  /**
   * Get user's following list
   */
  async getFollowing(userId: string): Promise<UserWithRelationshipDto[]> {
    this.logger.log(`Getting following for user ${userId}`);

    // Validate user exists
    await this.validateUsersExist([userId]);

    const followRelationships = await this.prisma.userRelationship.findMany({
      where: {
        fromUserId: userId,
        type: RelationshipType.FOLLOW,
        status: RelationshipStatus.ACCEPTED,
      },
    });

    // Extract following user IDs
    const followingUserIds = followRelationships.map((rel) => rel.toUserId);

    // Bulk fetch user details
    const users = await this.bulkFetchUsers(followingUserIds);
    const userMap = new Map(users.map((user) => [user.id, user]));

    // Combine relationship data with user details
    const following: UserWithRelationshipDto[] = [];
    for (const relationship of followRelationships) {
      const user = userMap.get(relationship.toUserId);
      if (user) {
        following.push({
          id: user.id,
          slug: user.slug,
          nickname: user.nickname ?? user.email?.split('@')[0] ?? 'Unknown',
          email: user.email ?? '',
          profilePictureUrl: user.profile?.profilePictureUrl,
          relationshipType: RelationshipType.FOLLOW,
          relationshipStatus: RelationshipStatus.ACCEPTED,
          relationshipDate: relationship.createdAt,
        });
      }
    }

    this.logger.log(`Found ${following.length} following for user ${userId}`);
    return following;
  }

  /**
   * Get sent friend requests
   */
  async getSentFriendRequests(
    userId: string,
  ): Promise<FriendRequestResponseDto[]> {
    this.logger.log(`Getting sent friend requests for user ${userId}`);

    // Validate user exists
    await this.validateUsersExist([userId]);

    const requests = await this.prisma.userRelationship.findMany({
      where: {
        fromUserId: userId,
        type: RelationshipType.FRIEND,
        status: RelationshipStatus.PENDING,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Extract target user IDs
    const targetUserIds = requests.map((request) => request.toUserId);

    // Bulk fetch user details
    const users = await this.bulkFetchUsers(targetUserIds);
    const userMap = new Map(users.map((user) => [user.id, user]));

    // Combine request data with user details
    const requestsWithUsers: FriendRequestResponseDto[] = [];
    for (const request of requests) {
      const user = userMap.get(request.toUserId);
      if (user) {
        requestsWithUsers.push({
          id: request.id,
          fromUserId: request.fromUserId,
          toUserId: request.toUserId,
          status: request.status,
          message: this.extractMessageFromMetadata(request.metadata),
          createdAt: request.createdAt,
          toUser: {
            id: user.id,
            slug: user.slug,
            nickname: user.nickname ?? user.email?.split('@')[0] ?? 'Unknown',
            email: user.email ?? '',
            profilePictureUrl: user.profile?.profilePictureUrl,
          },
        });
      }
    }

    this.logger.log(
      `Found ${requestsWithUsers.length} sent friend requests for user ${userId}`,
    );
    return requestsWithUsers;
  }

  /**
   * Get received friend requests
   */
  async getReceivedFriendRequests(
    userId: string,
  ): Promise<FriendRequestResponseDto[]> {
    this.logger.log(`Getting received friend requests for user ${userId}`);

    // Validate user exists
    await this.validateUsersExist([userId]);

    const requests = await this.prisma.userRelationship.findMany({
      where: {
        toUserId: userId,
        type: RelationshipType.FRIEND,
        status: RelationshipStatus.PENDING,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Extract sender user IDs
    const senderUserIds = requests.map((request) => request.fromUserId);

    // Bulk fetch user details
    const users = await this.bulkFetchUsers(senderUserIds);
    const userMap = new Map(users.map((user) => [user.id, user]));

    // Combine request data with user details
    const requestsWithUsers: FriendRequestResponseDto[] = [];
    for (const request of requests) {
      const user = userMap.get(request.fromUserId);
      if (user) {
        requestsWithUsers.push({
          id: request.id,
          fromUserId: request.fromUserId,
          toUserId: request.toUserId,
          status: request.status,
          message: this.extractMessageFromMetadata(request.metadata),
          createdAt: request.createdAt,
          fromUser: {
            id: user.id,
            slug: user.slug,
            nickname: user.nickname ?? user.email?.split('@')[0] ?? 'Unknown',
            email: user.email ?? '',
            profilePictureUrl: user.profile?.profilePictureUrl,
          },
        });
      }
    }

    this.logger.log(
      `Found ${requestsWithUsers.length} received friend requests for user ${userId}`,
    );
    return requestsWithUsers;
  }

  /**
   * Get social stats for a user
   */
  async getSocialStats(userId: string): Promise<SocialStatsResponseDto> {
    this.logger.log(`Getting social stats for user ${userId}`);

    // Validate user exists
    await this.validateUsersExist([userId]);

    // Get stats from cache table or calculate
    let stats = await this.prisma.userSocialStats.findUnique({
      where: { userId },
    });

    if (!stats) {
      // Calculate stats if not in cache
      const friendsCount = await this.prisma.userRelationship.count({
        where: {
          OR: [
            {
              fromUserId: userId,
              type: RelationshipType.FRIEND,
              status: RelationshipStatus.ACCEPTED,
            },
            {
              toUserId: userId,
              type: RelationshipType.FRIEND,
              status: RelationshipStatus.ACCEPTED,
            },
          ],
        },
      });

      const followersCount = await this.prisma.userRelationship.count({
        where: {
          toUserId: userId,
          type: RelationshipType.FOLLOW,
          status: RelationshipStatus.ACCEPTED,
        },
      });

      const followingCount = await this.prisma.userRelationship.count({
        where: {
          fromUserId: userId,
          type: RelationshipType.FOLLOW,
          status: RelationshipStatus.ACCEPTED,
        },
      });

      // Create stats record
      stats = await this.prisma.userSocialStats.create({
        data: {
          userId,
          friendsCount,
          followersCount,
          followingCount,
        },
      });
    }

    return {
      userId: stats.userId,
      friendsCount: stats.friendsCount,
      followersCount: stats.followersCount,
      followingCount: stats.followingCount,
      updatedAt: stats.updatedAt,
    };
  }

  /**
   * Get relationship status between two users
   */
  async getRelationshipStatus(
    userId: string,
    targetUserId: string,
  ): Promise<RelationshipStatusResponseDto> {
    this.logger.log(
      `Getting relationship status between ${userId} and ${targetUserId}`,
    );

    const relationships = await this.prisma.userRelationship.findMany({
      where: {
        OR: [
          { fromUserId: userId, toUserId: targetUserId },
          { fromUserId: targetUserId, toUserId: userId },
        ],
        status: RelationshipStatus.ACCEPTED,
      },
    });

    const isFollowing = relationships.some(
      (r) =>
        r.fromUserId === userId &&
        r.toUserId === targetUserId &&
        r.type === RelationshipType.FOLLOW,
    );

    const isFollowedBy = relationships.some(
      (r) =>
        r.fromUserId === targetUserId &&
        r.toUserId === userId &&
        r.type === RelationshipType.FOLLOW,
    );

    const friendship = relationships.find(
      (r) => r.type === RelationshipType.FRIEND,
    );

    const isFriend = !!friendship;

    // Check for pending friend request
    const pendingRequest = await this.prisma.userRelationship.findFirst({
      where: {
        OR: [
          { fromUserId: userId, toUserId: targetUserId },
          { fromUserId: targetUserId, toUserId: userId },
        ],
        type: RelationshipType.FRIEND,
        status: RelationshipStatus.PENDING,
      },
    });

    const hasPendingFriendRequest = !!pendingRequest;
    const canSendFriendRequest = !isFriend && !hasPendingFriendRequest;

    return {
      userId: targetUserId,
      isFollowing,
      isFollowedBy,
      isFriend,
      friendshipDate: friendship?.createdAt,
      followDate: relationships.find(
        (r) => r.fromUserId === userId && r.type === RelationshipType.FOLLOW,
      )?.createdAt,
      hasPendingFriendRequest,
      canSendFriendRequest,
    };
  }

  /**
   * Get friend suggestions for a user using "friends of friends" algorithm
   */
  async getFriendSuggestions(
    userId: string,
  ): Promise<FriendSuggestionsResponseDto> {
    this.logger.log(`Getting friend suggestions for user ${userId}`);

    // Validate user exists
    await this.validateUsersExist([userId]);

    // Step 1: Get current user's existing friends (both directions)
    const existingFriendships = await this.prisma.userRelationship.findMany({
      where: {
        OR: [
          {
            fromUserId: userId,
            type: RelationshipType.FRIEND,
            status: RelationshipStatus.ACCEPTED,
          },
          {
            toUserId: userId,
            type: RelationshipType.FRIEND,
            status: RelationshipStatus.ACCEPTED,
          },
        ],
      },
    });

    const existingFriendIds = new Set(
      existingFriendships.map((fr) =>
        fr.fromUserId === userId ? fr.toUserId : fr.fromUserId,
      ),
    );

    // Step 2: Get pending friend requests (both sent and received)
    const pendingRequests = await this.prisma.userRelationship.findMany({
      where: {
        OR: [
          {
            fromUserId: userId,
            type: RelationshipType.FRIEND,
            status: RelationshipStatus.PENDING,
          },
          {
            toUserId: userId,
            type: RelationshipType.FRIEND,
            status: RelationshipStatus.PENDING,
          },
        ],
      },
    });

    const pendingUserIds = new Set(
      pendingRequests.map((req) =>
        req.fromUserId === userId ? req.toUserId : req.fromUserId,
      ),
    );

    // Step 3: Get friends of friends (2nd degree connections)
    const friendsOfFriends = await this.prisma.userRelationship.findMany({
      where: {
        OR: [
          {
            fromUserId: { in: Array.from(existingFriendIds) },
            type: RelationshipType.FRIEND,
            status: RelationshipStatus.ACCEPTED,
          },
          {
            toUserId: { in: Array.from(existingFriendIds) },
            type: RelationshipType.FRIEND,
            status: RelationshipStatus.ACCEPTED,
          },
        ],
      },
    });

    // Step 4: Count mutual friends and create suggestions map
    const suggestionsMap = new Map<
      string,
      { count: number; mutualFriends: string[] }
    >();

    for (const relationship of friendsOfFriends) {
      const suggestedUserId =
        relationship.fromUserId === userId ||
        existingFriendIds.has(relationship.fromUserId)
          ? relationship.toUserId
          : relationship.fromUserId;

      // Skip if it's the current user, already a friend, or has pending request
      if (
        suggestedUserId === userId ||
        existingFriendIds.has(suggestedUserId) ||
        pendingUserIds.has(suggestedUserId)
      ) {
        continue;
      }

      const mutualFriendId =
        relationship.fromUserId === suggestedUserId
          ? relationship.toUserId
          : relationship.fromUserId;

      if (!suggestionsMap.has(suggestedUserId)) {
        suggestionsMap.set(suggestedUserId, { count: 0, mutualFriends: [] });
      }

      const suggestion = suggestionsMap.get(suggestedUserId)!;
      if (!suggestion.mutualFriends.includes(mutualFriendId)) {
        suggestion.count++;
        suggestion.mutualFriends.push(mutualFriendId);
      }
    }

    // Step 5: Bulk fetch user details for suggestions
    const suggestionUserIds = Array.from(suggestionsMap.keys());
    const users = await this.bulkFetchUsers(suggestionUserIds);
    const userMap = new Map(users.map((user) => [user.id, user]));

    // Step 6: Build final suggestions with user details
    const suggestions: FriendSuggestionDto[] = [];

    for (const [suggestedUserId, { count }] of suggestionsMap.entries()) {
      const user = userMap.get(suggestedUserId);
      if (user) {
        // Calculate suggestion score based on mutual friends
        const suggestionScore = Math.min(count * 0.2 + 0.3, 1.0); // 0.3 base + 0.2 per mutual friend, max 1.0

        const suggestionReasons = [];
        if (count > 0) {
          suggestionReasons.push(
            `${count} mutual friend${count > 1 ? 's' : ''}`,
          );
        } else {
          suggestionReasons.push('In your network');
        }

        suggestions.push({
          id: user.id,
          nickname: user.nickname ?? user.email?.split('@')[0] ?? 'Unknown',
          email: user.email ?? '',
          profilePictureUrl: user.profile?.profilePictureUrl,
          mutualFriendsCount: count,
          suggestionScore,
          suggestionReasons,
          location: undefined,
        });
      }
    }

    // Step 7: Sort by suggestion score (highest first) and limit results
    suggestions.sort((a, b) => b.suggestionScore - a.suggestionScore);
    const limitedSuggestions = suggestions.slice(0, 20); // Limit to top 20 suggestions

    this.logger.log(
      `Found ${limitedSuggestions.length} friend suggestions for user ${userId}`,
    );
    return {
      suggestions: limitedSuggestions,
      totalCount: limitedSuggestions.length,
      lastUpdated: new Date(),
    };
  }

  /**
   * Private helper methods
   */

  /**
   * Bulk fetch users from user service (PERFORMANCE OPTIMIZATION)
   * This replaces individual user service calls to solve N+1 query problem
   */
  private async bulkFetchUsers(userIds: string[]): Promise<UserResponseDto[]> {
    if (userIds.length === 0) {
      return [];
    }

    try {
      const users = await this.microserviceClient.sendAndUnwrap<
        UserResponseDto[]
      >(this.userService, USER_PATTERNS.USER_BULK_FIND_BY_IDS, userIds);

      this.logger.log(`Successfully fetched ${users.length} users in bulk`);
      return users;
    } catch (error) {
      this.logger.error(`Failed to bulk fetch users: ${error}`);
      return [];
    }
  }

  private async validateUsersExist(userIds: string[]): Promise<void> {
    for (const userId of userIds) {
      try {
        await this.microserviceClient.sendAndUnwrap<UserResponseDto>(
          this.userService,
          USER_PATTERNS.USER_FIND_BY_ID,
          userId,
        );
      } catch {
        throw new NotFoundException(`User with ID ${userId} not found`);
      }
    }
  }

  private async findRelationship(
    fromUserId: string,
    toUserId: string,
    type: RelationshipType,
  ): Promise<UserRelationship | null> {
    return await this.prisma.userRelationship.findFirst({
      where: { fromUserId, toUserId, type },
    });
  }

  private async createFollowRelationships(
    userId1: string,
    userId2: string,
  ): Promise<void> {
    const followData = [
      {
        fromUserId: userId1,
        toUserId: userId2,
        type: RelationshipType.FOLLOW,
        status: RelationshipStatus.ACCEPTED,
      },
      {
        fromUserId: userId2,
        toUserId: userId1,
        type: RelationshipType.FOLLOW,
        status: RelationshipStatus.ACCEPTED,
      },
    ];

    for (const data of followData) {
      await this.prisma.userRelationship.upsert({
        where: {
          fromUserId_toUserId_type: {
            fromUserId: data.fromUserId,
            toUserId: data.toUserId,
            type: data.type,
          },
        },
        create: data,
        update: { status: data.status },
      });
    }
  }

  private async updateSocialStats(userIds: string[]): Promise<void> {
    for (const userId of userIds) {
      const friendsCount = await this.prisma.userRelationship.count({
        where: {
          OR: [
            {
              fromUserId: userId,
              type: RelationshipType.FRIEND,
              status: RelationshipStatus.ACCEPTED,
            },
            {
              toUserId: userId,
              type: RelationshipType.FRIEND,
              status: RelationshipStatus.ACCEPTED,
            },
          ],
        },
      });

      const followersCount = await this.prisma.userRelationship.count({
        where: {
          toUserId: userId,
          type: RelationshipType.FOLLOW,
          status: RelationshipStatus.ACCEPTED,
        },
      });

      const followingCount = await this.prisma.userRelationship.count({
        where: {
          fromUserId: userId,
          type: RelationshipType.FOLLOW,
          status: RelationshipStatus.ACCEPTED,
        },
      });

      await this.prisma.userSocialStats.upsert({
        where: { userId },
        create: {
          userId,
          friendsCount,
          followersCount,
          followingCount,
        },
        update: {
          friendsCount,
          followersCount,
          followingCount,
        },
      });
    }
  }

  private extractMessageFromMetadata(metadata: unknown): string | undefined {
    if (metadata && typeof metadata === 'object' && 'message' in metadata) {
      const msg = metadata.message;
      return typeof msg === 'string' ? msg : undefined;
    }
    return undefined;
  }

  private mapToRelationshipResponse(
    relationship: UserRelationship,
  ): RelationshipResponseDto {
    return {
      id: relationship.id,
      fromUserId: relationship.fromUserId,
      toUserId: relationship.toUserId,
      type: relationship.type,
      status: relationship.status,
      metadata: relationship.metadata,
      createdAt: relationship.createdAt,
      updatedAt: relationship.updatedAt,
    };
  }
}
