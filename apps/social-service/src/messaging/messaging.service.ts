import {
  AddGroupMembersDto,
  AdminConversationCategoryDto,
  AdminConversationDto,
  AdminConversationListDto,
  AdminConversationPriorityDto,
  AdminConversationStatusDto,
  ConversationDto,
  ConversationListDto,
  ConversationParticipantDto,
  ConversationTypeDto,
  CreateAdminConversationDto,
  CreateDirectConversationDto,
  CreateGroupConversationDto,
  DeleteMessageDto,
  EditMessageDto,
  GetAdminConversationsDto,
  GetConversationsDto,
  GetMessagesDto,
  GroupMemberRoleDto,
  GroupPrivacyDto,
  MarkMessagesReadDto,
  MessageDto,
  MessageListDto,
  MessagePermission,
  MessageStatusDto,
  MessageTypeDto,
  MicroserviceClient,
  NotificationType,
  ReactToMessageDto,
  RemoveGroupMemberDto,
  SendMessageDto,
  SetTypingIndicatorDto,
  UpdateAdminConversationDto,
  UpdateGroupConversationDto,
  UserResponseDto,
  UserRole,
} from '@app/common';
import type { MessageDto as MessageDtoType } from '@app/common/types/messaging.types';
import {
  MICROSERVICE_TOKENS,
  NOTIFICATION_PATTERNS,
  SOCKET_PATTERNS,
  USER_PATTERNS,
} from '@app/microservices';
import {
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PrismaService } from '../database/prisma.service';
import {
  AdminConversation,
  AdminConversationCategory,
  AdminConversationPriority,
  AdminConversationStatus,
  Conversation,
  ConversationParticipant,
  ConversationType,
  GroupMemberRole,
  GroupPrivacy,
  Message,
  MessageMedia,
  MessageStatus,
  MessageType,
  Prisma,
  ReactionType,
} from '../generated/prisma';

@Injectable()
export class MessagingService {
  private readonly logger = new Logger(MessagingService.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    private readonly prisma: PrismaService,
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.NOTIFICATION_SERVICE)
    private readonly notificationService: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.SOCKET_SERVICE)
    private readonly socketService: ClientProxy,
  ) {}

  // ============================================================
  // PRIVACY AND PERMISSION CHECKS
  // ============================================================

  /**
   * Check if a user can send messages to another user based on their privacy settings
   */
  private async canSendMessageToUser(
    senderId: string,
    recipientId: string,
  ): Promise<{ allowed: boolean; reason?: string }> {
    if (senderId === recipientId) {
      return { allowed: false, reason: 'Cannot send message to yourself' };
    }

    try {
      const sender =
        await this.microserviceClient.sendAndUnwrap<UserResponseDto>(
          this.userService,
          USER_PATTERNS.USER_FIND_BY_ID,
          senderId,
          { operation: 'check sender permissions and gender' },
        );

      if (sender.roles?.includes(UserRole.ADMIN)) {
        return { allowed: true };
      }
      const recipient =
        await this.microserviceClient.sendAndUnwrap<UserResponseDto>(
          this.userService,
          USER_PATTERNS.USER_FIND_BY_ID,
          recipientId,
          { operation: 'check message permissions' },
        );

      const allowMessagesFrom = recipient.profile?.allowMessagesFrom ?? [];

      // Block all messages - if NONE is in the list
      if (allowMessagesFrom.includes(MessagePermission.NONE)) {
        return { allowed: false, reason: 'User does not accept messages' };
      }

      // Allow all messages - if EVERYONE is in the list
      if (allowMessagesFrom.includes(MessagePermission.EVERYONE)) {
        return { allowed: true };
      }

      // Gender-based filtering: check if sender's gender matches recipient's preference
      const senderGender = sender.profile?.genderIdentity;

      if (!senderGender) {
        return {
          allowed: false,
          reason:
            'Unable to verify gender identity. Please complete your profile.',
        };
      }

      if (
        allowMessagesFrom.length > 0 &&
        allowMessagesFrom.some(
          (permission) => String(permission) === String(senderGender),
        )
      ) {
        return { allowed: true };
      }

      return {
        allowed: false,
        reason: 'User only accepts messages from specific gender identities',
      };
    } catch (error) {
      this.logger.error('Error checking message permissions:', error);
      return { allowed: false, reason: 'Unable to verify message permissions' };
    }
  }

  /**
   * Check if two users are friends
   */
  private async checkFriendship(
    userId1: string,
    userId2: string,
  ): Promise<boolean> {
    try {
      // Check both directions of friendship
      const friendship = await this.prisma.userRelationship.findFirst({
        where: {
          OR: [
            {
              fromUserId: userId1,
              toUserId: userId2,
              type: 'FRIEND',
              status: 'ACCEPTED',
            },
            {
              fromUserId: userId2,
              toUserId: userId1,
              type: 'FRIEND',
              status: 'ACCEPTED',
            },
          ],
        },
      });

      return !!friendship;
    } catch (error) {
      this.logger.error('Error checking friendship:', error);
      return false;
    }
  }

  /**
   * Check if user has permission to perform action in conversation
   */
  private async checkConversationPermission(
    userId: string,
    conversationId: string,
    requiredRole?: GroupMemberRole,
  ): Promise<ConversationParticipant & { conversation: Conversation }> {
    const participant = await this.prisma.conversationParticipant.findUnique({
      where: {
        conversationId_userId: {
          conversationId,
          userId,
        },
      },
      include: {
        conversation: true,
      },
    });

    if (!participant || !participant.isActive) {
      const conversation = await this.prisma.conversation.findUnique({
        where: { id: conversationId },
      });

      if (conversation?.category === 'admin_support') {
        const user =
          await this.microserviceClient.sendAndUnwrap<UserResponseDto>(
            this.userService,
            USER_PATTERNS.USER_FIND_BY_ID,
            userId,
            { operation: 'check admin access to support conversation' },
          );

        if (user.roles?.includes(UserRole.ADMIN)) {
          const newParticipant =
            await this.prisma.conversationParticipant.create({
              data: {
                conversationId,
                userId,
                role: null,
                isActive: true,
                canSendMessages: true,
              },
              include: {
                conversation: true,
              },
            });

          return newParticipant as ConversationParticipant & {
            conversation: Conversation;
          };
        }
      }

      throw new ForbiddenException('You are not a member of this conversation');
    }

    if (!participant.canSendMessages) {
      throw new ForbiddenException(
        'You do not have permission to send messages in this conversation',
      );
    }

    if (
      requiredRole &&
      participant.conversation.type === ConversationType.GROUP
    ) {
      const userRole = participant.role;
      const roleHierarchy = {
        [GroupMemberRole.MEMBER]: 1,
        [GroupMemberRole.MODERATOR]: 2,
        [GroupMemberRole.ADMIN]: 3,
      };

      if (!userRole || roleHierarchy[userRole] < roleHierarchy[requiredRole]) {
        throw new ForbiddenException(
          `This action requires ${requiredRole} role`,
        );
      }
    }

    return participant;
  }

  // ============================================================
  // DIRECT CONVERSATIONS
  // ============================================================

  /**
   * Create or get existing direct conversation between two users
   */
  async createDirectConversation(
    senderId: string,
    dto: CreateDirectConversationDto,
  ): Promise<ConversationDto> {
    this.logger.log(
      `Creating direct conversation between ${senderId} and ${dto.recipientId}`,
    );
    this.logger.debug(
      `[DEBUG] createDirectConversation params:`,
      JSON.stringify({ senderId, dto }),
    );

    // Check if sender can message recipient
    const permissionCheck = await this.canSendMessageToUser(
      senderId,
      dto.recipientId,
    );
    if (!permissionCheck.allowed) {
      throw new ForbiddenException(permissionCheck.reason);
    }

    // Check if conversation already exists
    this.logger.debug(
      `[DEBUG] Checking for existing conversation between ${senderId} and ${dto.recipientId}`,
    );

    // First, let's find all conversations for the sender to debug
    const allSenderConversations = await this.prisma.conversation.findMany({
      where: {
        participants: {
          some: {
            userId: senderId,
            isActive: true,
          },
        },
      },
      include: {
        participants: true,
      },
    });

    this.logger.debug(
      `[DEBUG] Found ${allSenderConversations.length} conversations for sender ${senderId}:`,
      allSenderConversations.map((conv) => ({
        id: conv.id,
        type: conv.type,
        participantIds: conv.participants.map((p) => p.userId),
        activeParticipants: conv.participants
          .filter((p) => p.isActive)
          .map((p) => p.userId),
      })),
    );

    // The correct way to find a direct conversation between exactly two users
    const existingConversation = await this.prisma.conversation.findFirst({
      where: {
        type: ConversationType.DIRECT,
        AND: [
          {
            participants: {
              some: {
                userId: senderId,
                isActive: true,
              },
            },
          },
          {
            participants: {
              some: {
                userId: dto.recipientId,
                isActive: true,
              },
            },
          },
        ],
      },
      include: {
        participants: {
          where: {
            isActive: true,
          },
        },
        messages: {
          take: 1,
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
          include: { media: true },
        },
      },
    });

    // Additional check to ensure it's exactly a 2-person direct conversation
    if (
      existingConversation &&
      existingConversation.participants.length !== 2
    ) {
      this.logger.warn(
        `[DEBUG] Found conversation ${existingConversation.id} but it has ${existingConversation.participants.length} participants, not 2. Skipping.`,
      );
      // Don't use this conversation, create a new one
    }

    this.logger.debug(
      `[DEBUG] Existing conversation search result:`,
      existingConversation
        ? {
            id: existingConversation.id,
            type: existingConversation.type,
            participantCount: existingConversation.participants.length,
            messageCount: existingConversation.messages.length || 0,
          }
        : 'null',
    );

    if (
      existingConversation &&
      existingConversation.participants.length === 2
    ) {
      // Return existing conversation
      this.logger.debug(
        `[DEBUG] Returning existing conversation ${existingConversation.id}`,
      );
      const dto = await this.mapConversationToDto(
        existingConversation,
        senderId,
      );
      this.logger.debug(`[DEBUG] Existing conversation DTO:`, {
        id: dto.id,
        name: dto.name,
        lastMessage: dto.lastMessage ? dto.lastMessage.content : 'null',
      });
      return dto;
    }

    // Create new direct conversation
    const conversation = await this.prisma.conversation.create({
      data: {
        type: ConversationType.DIRECT,
        participants: {
          create: [
            {
              userId: senderId,
              isActive: true,
              canSendMessages: true,
              notifications: true,
            },
            {
              userId: dto.recipientId,
              isActive: true,
              canSendMessages: true,
              notifications: true,
            },
          ],
        },
      },
      include: {
        participants: true,
      },
    });

    // Send initial message if provided
    if (dto.initialMessage || dto.initialMedia?.length) {
      await this.sendMessage(senderId, {
        conversationId: conversation.id,
        content: dto.initialMessage,
        media: dto.initialMedia,
        type: dto.initialMedia?.length
          ? MessageTypeDto.IMAGE
          : MessageTypeDto.TEXT,
      });
    }

    this.logger.log(`Direct conversation created: ${conversation.id}`);
    return await this.mapConversationToDto(conversation, senderId);
  }

  // ============================================================
  // GROUP CONVERSATIONS
  // ============================================================

  /**
   * Create a new group conversation
   */
  async createGroupConversation(
    creatorId: string,
    dto: CreateGroupConversationDto,
  ): Promise<ConversationDto> {
    this.logger.log(`Creating group conversation: ${dto.name}`);

    // Validate initial members (excluding creator)
    const memberIds = dto.initialMemberIds.filter((id) => id !== creatorId);
    if (memberIds.length === 0) {
      throw new ForbiddenException(
        'At least one other member is required for a group',
      );
    }

    // Check if creator can message all initial members for private/secret groups
    if (dto.privacy !== GroupPrivacyDto.PUBLIC) {
      for (const memberId of memberIds) {
        const permissionCheck = await this.canSendMessageToUser(
          creatorId,
          memberId,
        );
        if (!permissionCheck.allowed) {
          throw new ForbiddenException(
            `Cannot add user ${memberId}: ${permissionCheck.reason}`,
          );
        }
      }
    }

    // Create group conversation
    const conversation = await this.prisma.conversation.create({
      data: {
        type: ConversationType.GROUP,
        name: dto.name,
        description: dto.description,
        imageUrl: dto.imageUrl,
        privacy: dto.privacy as GroupPrivacy,
        maxMembers: dto.maxMembers ?? 100,
        allowInvites: dto.allowInvites ?? true,
        participants: {
          create: [
            // Creator as admin
            {
              userId: creatorId,
              role: GroupMemberRole.ADMIN,
              isActive: true,
              canSendMessages: true,
              notifications: true,
            },
            // Initial members
            ...memberIds.map((memberId) => ({
              userId: memberId,
              role: GroupMemberRole.MEMBER,
              isActive: true,
              canSendMessages: true,
              notifications: true,
              invitedBy: creatorId,
            })),
          ],
        },
      },
      include: {
        participants: true,
      },
    });

    // Send system message about group creation
    await this.createSystemMessage(
      conversation.id,
      `Group "${dto.name}" was created`,
      MessageTypeDto.SYSTEM,
    );

    // Notify all members about group creation
    await this.notifyGroupMembers(
      conversation.id,
      memberIds,
      'GROUP_CREATED',
      `You were added to group "${dto.name}"`,
      { groupId: conversation.id, groupName: dto.name },
    );

    // Emit real-time event
    await this.emitConversationEvent('conversation_created', conversation.id, {
      conversation: await this.mapConversationToDto(conversation, creatorId),
    });

    this.logger.log(`Group conversation created: ${conversation.id}`);
    return await this.mapConversationToDto(conversation, creatorId);
  }

  /**
   * Update group conversation settings
   */
  async updateGroupConversation(
    userId: string,
    dto: UpdateGroupConversationDto,
  ): Promise<ConversationDto> {
    // Check admin permission
    await this.checkConversationPermission(
      userId,
      dto.conversationId,
      GroupMemberRole.ADMIN,
    );

    const conversation = await this.prisma.conversation.update({
      where: { id: dto.conversationId },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.imageUrl !== undefined && { imageUrl: dto.imageUrl }),
        ...(dto.privacy && { privacy: dto.privacy as GroupPrivacy }),
        ...(dto.maxMembers && { maxMembers: dto.maxMembers }),
        ...(dto.allowInvites !== undefined && {
          allowInvites: dto.allowInvites,
        }),
      },
      include: {
        participants: true,
      },
    });

    // Create system message about update
    const updates = [];
    if (dto.name) updates.push(`name changed to "${dto.name}"`);
    if (dto.description !== undefined) updates.push('description updated');
    if (dto.privacy) updates.push(`privacy changed to ${dto.privacy}`);
    if (updates.length > 0) {
      await this.createSystemMessage(
        conversation.id,
        `Group settings updated: ${updates.join(', ')}`,
        MessageTypeDto.SYSTEM,
      );
    }

    // Emit real-time event
    await this.emitConversationEvent('conversation_updated', conversation.id, {
      conversation: await this.mapConversationToDto(conversation, userId),
      updatedFields: Object.keys(dto).filter((key) => key !== 'conversationId'),
    });

    return await this.mapConversationToDto(conversation, userId);
  }

  /**
   * Add members to group conversation
   */
  async addGroupMembers(
    userId: string,
    dto: AddGroupMembersDto,
  ): Promise<ConversationParticipantDto[]> {
    const participant = await this.checkConversationPermission(
      userId,
      dto.conversationId,
      GroupMemberRole.MODERATOR,
    );

    const conversation = participant.conversation;

    // Check if group allows invites or user is admin
    if (
      !conversation.allowInvites &&
      participant.role !== GroupMemberRole.ADMIN
    ) {
      throw new ForbiddenException(
        'This group does not allow member invitations',
      );
    }

    // Check group capacity
    const currentMemberCount = await this.prisma.conversationParticipant.count({
      where: {
        conversationId: dto.conversationId,
        isActive: true,
      },
    });

    if (
      currentMemberCount + dto.userIds.length >
      (conversation.maxMembers ?? 100)
    ) {
      throw new ForbiddenException(
        'Adding these members would exceed group capacity',
      );
    }

    // Check permissions for private/secret groups
    if (conversation.privacy !== GroupPrivacy.PUBLIC) {
      for (const memberId of dto.userIds) {
        const permissionCheck = await this.canSendMessageToUser(
          userId,
          memberId,
        );
        if (!permissionCheck.allowed) {
          throw new ForbiddenException(
            `Cannot add user ${memberId}: ${permissionCheck.reason}`,
          );
        }
      }
    }

    // Add new members
    const newParticipants = await Promise.all(
      dto.userIds.map(async (memberId) => {
        // Check if already a member
        const existingParticipant =
          await this.prisma.conversationParticipant.findUnique({
            where: {
              conversationId_userId: {
                conversationId: dto.conversationId,
                userId: memberId,
              },
            },
          });

        if (existingParticipant) {
          if (existingParticipant.isActive) {
            throw new ForbiddenException(
              `User ${memberId} is already a member`,
            );
          } else {
            // Reactivate previous member
            return this.prisma.conversationParticipant.update({
              where: { id: existingParticipant.id },
              data: {
                isActive: true,
                canSendMessages: true,
                notifications: true,
                joinedAt: new Date(),
                leftAt: null,
                invitedBy: userId,
              },
            });
          }
        }

        // Create new participant
        return this.prisma.conversationParticipant.create({
          data: {
            conversationId: dto.conversationId,
            userId: memberId,
            role: GroupMemberRole.MEMBER,
            isActive: true,
            canSendMessages: true,
            notifications: true,
            invitedBy: userId,
          },
        });
      }),
    );

    // Create system messages
    if (newParticipants.length > 0) {
      await this.createSystemMessage(
        dto.conversationId,
        `${newParticipants.length} user(s) joined the group`,
        MessageTypeDto.SYSTEM,
      );
    }

    // Notify new members
    await this.notifyGroupMembers(
      dto.conversationId,
      dto.userIds,
      'GROUP_JOINED',
      `You were added to group "${conversation.name}"`,
      { groupId: conversation.id, groupName: conversation.name },
    );

    // Emit real-time events
    for (const newParticipant of newParticipants) {
      await this.emitConversationEvent(
        'participant_joined',
        dto.conversationId,
        {
          participant: this.mapParticipantToDto(newParticipant),
          invitedBy: userId,
        },
      );
    }

    return newParticipants.map((p) => this.mapParticipantToDto(p));
  }

  /**
   * Remove member from group conversation
   */
  async removeGroupMember(
    userId: string,
    dto: RemoveGroupMemberDto,
  ): Promise<{ success: boolean; message: string }> {
    const requesterParticipant = await this.checkConversationPermission(
      userId,
      dto.conversationId,
      GroupMemberRole.MODERATOR,
    );

    const targetParticipant =
      await this.prisma.conversationParticipant.findUnique({
        where: {
          conversationId_userId: {
            conversationId: dto.conversationId,
            userId: dto.userId,
          },
        },
      });

    if (!targetParticipant?.isActive) {
      throw new NotFoundException('User is not a member of this group');
    }

    // Check role hierarchy - cannot remove someone with equal or higher role
    const roleHierarchy = {
      [GroupMemberRole.MEMBER]: 1,
      [GroupMemberRole.MODERATOR]: 2,
      [GroupMemberRole.ADMIN]: 3,
    };

    const requesterRole = requesterParticipant.role ?? GroupMemberRole.MEMBER;
    const targetRole = targetParticipant.role ?? GroupMemberRole.MEMBER;

    if (
      roleHierarchy[requesterRole] <= roleHierarchy[targetRole] &&
      userId !== dto.userId
    ) {
      throw new ForbiddenException(
        'Cannot remove user with equal or higher role',
      );
    }

    // Deactivate participant
    await this.prisma.conversationParticipant.update({
      where: { id: targetParticipant.id },
      data: {
        isActive: false,
        leftAt: new Date(),
      },
    });

    // Create system message
    await this.createSystemMessage(
      dto.conversationId,
      userId === dto.userId
        ? 'User left the group'
        : 'User was removed from the group',
      MessageTypeDto.SYSTEM,
    );

    // Emit real-time event
    await this.emitConversationEvent('participant_left', dto.conversationId, {
      userId: dto.userId,
      leftAt: new Date(),
      wasRemoved: userId !== dto.userId,
    });

    return {
      success: true,
      message:
        userId === dto.userId
          ? 'Left group successfully'
          : 'Member removed successfully',
    };
  }

  // ============================================================
  // MESSAGES
  // ============================================================

  private async checkDailyMessageLimit(senderId: string): Promise<void> {
    const userResult = await this.microserviceClient.sendSafe<UserResponseDto>(
      this.userService,
      USER_PATTERNS.USER_FIND_BY_ID,
      senderId,
      { operation: 'check user verification status for message limit' },
    );

    if (!userResult.success || !userResult.data) {
      throw new ForbiddenException('Unable to verify user status');
    }

    if (userResult.data.identityVerified) {
      return;
    }

    const UNVERIFIED_DAILY_LIMIT = 5;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const quota = await this.prisma.dailyMessageQuota.upsert({
      where: {
        userId_date: {
          userId: senderId,
          date: today,
        },
      },
      update: {},
      create: {
        userId: senderId,
        date: today,
        messageCount: 0,
      },
    });

    if (quota.messageCount >= UNVERIFIED_DAILY_LIMIT) {
      throw new ForbiddenException(
        `Daily message limit reached (${UNVERIFIED_DAILY_LIMIT} messages/day for unverified users). Please verify your identity to send unlimited messages.`,
      );
    }
  }

  private async incrementDailyMessageCount(senderId: string): Promise<void> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await this.prisma.dailyMessageQuota.upsert({
      where: {
        userId_date: {
          userId: senderId,
          date: today,
        },
      },
      update: {
        messageCount: {
          increment: 1,
        },
      },
      create: {
        userId: senderId,
        date: today,
        messageCount: 1,
      },
    });
  }

  async sendMessage(
    senderId: string,
    dto: SendMessageDto,
  ): Promise<MessageDto> {
    this.logger.log(`Sending message to conversation ${dto.conversationId}`);

    await this.checkDailyMessageLimit(senderId);

    const participant = await this.checkConversationPermission(
      senderId,
      dto.conversationId,
    );
    const conversation = participant.conversation;

    // Validate message content
    if (!dto.content?.trim() && (!dto.media || dto.media.length === 0)) {
      throw new ForbiddenException('Message must have content or media');
    }

    // For direct conversations, check if recipient allows messages
    if (conversation.type === ConversationType.DIRECT) {
      const otherParticipant =
        await this.prisma.conversationParticipant.findFirst({
          where: {
            conversationId: dto.conversationId,
            userId: { not: senderId },
            isActive: true,
          },
        });

      if (otherParticipant) {
        const permissionCheck = await this.canSendMessageToUser(
          senderId,
          otherParticipant.userId,
        );
        if (!permissionCheck.allowed) {
          throw new ForbiddenException(permissionCheck.reason);
        }
      }
    }

    // TODO: ENCRYPTION POINT
    // This is where we would implement end-to-end encryption:
    // 1. Retrieve recipient's public keys
    // 2. Encrypt message content with recipient keys
    // 3. Store encrypted content in database
    // 4. Only recipients with private keys can decrypt
    // Example: const encryptedContent = await this.encryptMessage(dto.content, recipientKeys);

    // Create message
    const message = await this.prisma.message.create({
      data: {
        conversationId: dto.conversationId,
        senderId,
        content: dto.content?.trim() ?? null,
        type: dto.type as MessageType,
        replyToId: dto.replyToId,
        forwardedFromId: dto.forwardedFromId,
        media: dto.media?.length
          ? {
              create: dto.media.map((mediaItem, index) => ({
                fileKey: mediaItem.fileKey,
                url: mediaItem.url,
                filename: mediaItem.filename,
                mimeType: mediaItem.mimeType,
                fileSize: mediaItem.fileSize,
                width: mediaItem.width,
                height: mediaItem.height,
                duration: mediaItem.duration,
                thumbnail: mediaItem.thumbnail,
                order: mediaItem.order ?? index,
              })),
            }
          : undefined,
      },
      include: {
        media: true,
        replyTo: {
          include: { media: true },
        },
        forwardedFrom: {
          include: { media: true },
        },
      },
    });

    // Update conversation last message timestamp
    await this.prisma.conversation.update({
      where: { id: dto.conversationId },
      data: { lastMessageAt: new Date() },
    });

    // Create delivery status for all participants
    const allParticipants = await this.prisma.conversationParticipant.findMany({
      where: {
        conversationId: dto.conversationId,
        isActive: true,
        userId: { not: senderId }, // Exclude sender
      },
    });

    await this.prisma.messageDeliveryStatus.createMany({
      data: allParticipants.map((participant) => ({
        messageId: message.id,
        userId: participant.userId,
        status: MessageStatus.SENT,
      })),
    });

    // Emit real-time event to all conversation participants
    const messageDto = await this.mapMessageToDto(message);
    await this.emitConversationEvent('message_received', dto.conversationId, {
      message: messageDto,
    });

    // Send notifications to participants (respecting their notification settings)
    await this.notifyConversationParticipants(
      dto.conversationId,
      senderId,
      'NEW_MESSAGE',
      conversation.type === ConversationType.DIRECT
        ? 'New message'
        : `New message in ${conversation.name}`,
      {
        conversationId: dto.conversationId,
        messageId: message.id,
        messagePreview: dto.content?.substring(0, 100) ?? '[Media]',
      },
    );

    // Handle admin conversation notifications
    if (conversation.category === 'admin_support') {
      const adminConversation = await this.prisma.adminConversation.findUnique({
        where: { conversationId: dto.conversationId },
      });

      if (adminConversation) {
        // If sender is admin (not the user), notify the user about admin reply
        if (senderId !== adminConversation.userId) {
          await this.microserviceClient.sendAndWrap(
            this.notificationService,
            NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
            {
              userId: adminConversation.userId,
              type: NotificationType.ADMIN_CONVERSATION_NEW_MESSAGE,
              title: 'Admin Support Reply',
              message: 'An admin has replied to your support conversation',
              data: {
                conversationId: dto.conversationId,
                messageId: message.id,
                messagePreview: dto.content?.substring(0, 100) ?? '[Media]',
                category: adminConversation.category,
              },
              sourceUserId: senderId,
              sourceType: 'admin_conversation_message',
              sourceId: adminConversation.id,
            },
            { operation: 'send admin conversation notification' },
          );
        }
      }
    }

    await this.incrementDailyMessageCount(senderId);

    this.logger.log(`Message sent: ${message.id}`);
    return messageDto;
  }

  /**
   * Edit a message
   */
  async editMessage(userId: string, dto: EditMessageDto): Promise<MessageDto> {
    const message = await this.prisma.message.findUnique({
      where: { id: dto.messageId },
      include: {
        media: true,
        conversation: true,
      },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (message.senderId !== userId) {
      throw new ForbiddenException('You can only edit your own messages');
    }

    if (message.deletedAt) {
      throw new ForbiddenException('Cannot edit deleted message');
    }

    // Check if message is too old to edit (24 hours)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (message.createdAt < twentyFourHoursAgo) {
      throw new ForbiddenException('Cannot edit messages older than 24 hours');
    }

    const updatedMessage = await this.prisma.message.update({
      where: { id: dto.messageId },
      data: {
        content: dto.content,
        isEdited: true,
        editedAt: new Date(),
      },
      include: {
        media: true,
        replyTo: { include: { media: true } },
        forwardedFrom: { include: { media: true } },
      },
    });

    // Emit real-time event
    await this.emitConversationEvent(
      'message_updated',
      message.conversationId,
      {
        messageId: dto.messageId,
        content: dto.content,
        editedAt: new Date(),
      },
    );

    return await this.mapMessageToDto(updatedMessage);
  }

  /**
   * Delete a message
   */
  async deleteMessage(
    userId: string,
    dto: DeleteMessageDto,
  ): Promise<{ success: boolean }> {
    const message = await this.prisma.message.findUnique({
      where: { id: dto.messageId },
      include: { conversation: true },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Check permissions - sender can delete, or admin/moderator in groups
    let canDelete = message.senderId === userId;

    if (!canDelete && message.conversation.type === ConversationType.GROUP) {
      const participant = await this.prisma.conversationParticipant.findUnique({
        where: {
          conversationId_userId: {
            conversationId: message.conversationId,
            userId,
          },
        },
      });

      canDelete =
        participant?.role === GroupMemberRole.ADMIN ||
        participant?.role === GroupMemberRole.MODERATOR;
    }

    if (!canDelete) {
      throw new ForbiddenException(
        'You do not have permission to delete this message',
      );
    }

    // Soft delete message
    await this.prisma.message.update({
      where: { id: dto.messageId },
      data: { deletedAt: new Date() },
    });

    // Emit real-time event
    await this.emitConversationEvent(
      'message_deleted',
      message.conversationId,
      {
        messageId: dto.messageId,
        deletedAt: new Date(),
      },
    );

    return { success: true };
  }

  /**
   * React to a message
   */
  async reactToMessage(
    userId: string,
    dto: ReactToMessageDto,
  ): Promise<{ success: boolean }> {
    const message = await this.prisma.message.findUnique({
      where: { id: dto.messageId },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Check if user is participant in conversation
    await this.checkConversationPermission(userId, message.conversationId);

    // Check if reaction already exists
    const existingReaction = await this.prisma.messageReaction.findUnique({
      where: {
        messageId_userId: {
          messageId: dto.messageId,
          userId,
        },
      },
    });

    if (existingReaction) {
      if (existingReaction.reactionType === dto.reactionType) {
        // Remove reaction if same type
        await this.prisma.messageReaction.delete({
          where: { id: existingReaction.id },
        });

        await this.emitConversationEvent(
          'message_reaction_removed',
          message.conversationId,
          {
            messageId: dto.messageId,
            userId,
            reactionType: dto.reactionType,
          },
        );
      } else {
        // Update reaction type
        await this.prisma.messageReaction.update({
          where: { id: existingReaction.id },
          data: { reactionType: dto.reactionType as ReactionType },
        });

        await this.emitConversationEvent(
          'message_reaction_added',
          message.conversationId,
          {
            messageId: dto.messageId,
            userId,
            reactionType: dto.reactionType,
            previousReactionType: existingReaction.reactionType,
          },
        );
      }
    } else {
      // Create new reaction
      await this.prisma.messageReaction.create({
        data: {
          messageId: dto.messageId,
          userId,
          reactionType: dto.reactionType as ReactionType,
        },
      });

      await this.emitConversationEvent(
        'message_reaction_added',
        message.conversationId,
        {
          messageId: dto.messageId,
          userId,
          reactionType: dto.reactionType,
        },
      );
    }

    return { success: true };
  }

  /**
   * Mark messages as read
   */
  async markMessagesRead(
    userId: string,
    dto: MarkMessagesReadDto,
  ): Promise<{ success: boolean }> {
    // Check if user is participant
    await this.checkConversationPermission(userId, dto.conversationId);

    const readAt = new Date();

    // Update delivery status for all unread messages
    await this.prisma.messageDeliveryStatus.updateMany({
      where: {
        userId,
        status: { in: [MessageStatus.SENT, MessageStatus.DELIVERED] },
        message: {
          conversationId: dto.conversationId,
          ...(dto.lastMessageId && {
            createdAt: {
              lte: await this.prisma.message
                .findUnique({ where: { id: dto.lastMessageId } })
                .then((msg) => (msg?.createdAt ? new Date() : new Date())),
            },
          }),
        },
      },
      data: {
        status: MessageStatus.READ,
        readAt,
      },
    });

    // Update participant's last read info
    await this.prisma.conversationParticipant.update({
      where: {
        conversationId_userId: {
          conversationId: dto.conversationId,
          userId,
        },
      },
      data: {
        lastReadAt: readAt,
        lastReadMessageId: dto.lastMessageId,
      },
    });

    // Emit real-time event
    await this.emitConversationEvent(
      'messages_read_update',
      dto.conversationId,
      {
        userId,
        lastReadAt: readAt,
        lastReadMessageId: dto.lastMessageId,
      },
    );

    return { success: true };
  }

  // ============================================================
  // QUERIES
  // ============================================================

  /**
   * Get user's conversations
   */
  async getConversations(
    userId: string,
    dto: GetConversationsDto,
  ): Promise<ConversationListDto> {
    this.logger.debug(
      `[DEBUG] getConversations called for user ${userId} with params:`,
      JSON.stringify(dto),
    );
    const limit = Math.min(dto.limit ?? 20, 50);
    let cursor: Date | undefined;

    if (dto.cursor) {
      const cursorConversation = await this.prisma.conversation.findUnique({
        where: { id: dto.cursor },
      });
      cursor =
        cursorConversation?.lastMessageAt ?? cursorConversation?.updatedAt;
    }

    const where: Prisma.ConversationWhereInput = {
      AND: [
        // User must be an active participant
        {
          participants: {
            some: {
              userId,
              isActive: true,
            },
          },
        },
        // Exclude admin_support conversations - handle NULL properly
        {
          OR: [{ category: null }, { category: { not: 'admin_support' } }],
        },
        // Type filter if provided
        ...(dto.type ? [{ type: dto.type as ConversationType }] : []),
        // Cursor pagination
        ...(cursor
          ? [
              {
                OR: [
                  { lastMessageAt: { lt: cursor } },
                  { lastMessageAt: null, updatedAt: { lt: cursor } },
                ],
              },
            ]
          : []),
      ],
    };

    // Get user's conversation settings to filter archived conversations
    if (!dto.includeArchived) {
      const archivedConversationIds = await this.prisma.conversationSettings
        .findMany({
          where: { userId, isArchived: true },
          select: { conversationId: true },
        })
        .then((settings) => settings.map((s) => s.conversationId));

      if (archivedConversationIds.length > 0) {
        where.id = { notIn: archivedConversationIds };
      }
    }

    this.logger.debug(
      `[DEBUG] Querying conversations with where clause:`,
      JSON.stringify(where),
    );

    const conversations = await this.prisma.conversation.findMany({
      where,
      include: {
        participants: true,
        messages: {
          take: 1,
          where: { deletedAt: null }, // Only include non-deleted messages
          orderBy: { createdAt: 'desc' },
          include: { media: true },
        },
      },
      // Sort by most recent activity: lastMessageAt if exists, otherwise use createdAt
      // Note: In Prisma, we can't use COALESCE directly, so we'll sort in memory
      take: limit + 1,
    });

    // Sort conversations by most recent activity
    // Use lastMessageAt if it exists, otherwise use createdAt
    const sortedConversations = conversations.sort((a, b) => {
      const aDate = a.lastMessageAt ?? a.createdAt;
      const bDate = b.lastMessageAt ?? b.createdAt;
      return bDate.getTime() - aDate.getTime();
    });

    this.logger.debug(
      `[DEBUG] Found ${sortedConversations.length} conversations for user ${userId}`,
    );
    sortedConversations.forEach((conv, index) => {
      this.logger.debug(
        `[DEBUG] Conversation ${index}: id=${conv.id}, type=${conv.type}, name=${conv.name}, messages.length=${conv.messages.length}, lastMessageAt=${conv.lastMessageAt?.toISOString() ?? 'null'}, createdAt=${conv.createdAt.toISOString()}`,
      );
      if (conv.messages.length > 0) {
        const lastMsg = conv.messages[0];
        this.logger.debug(
          // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
          `[DEBUG] Last message: id=${lastMsg.id}, content="${lastMsg.content}", deletedAt=${lastMsg.deletedAt}, createdAt=${lastMsg.createdAt}`,
        );
      } else {
        this.logger.debug(
          `[DEBUG] No messages found for conversation ${conv.id}`,
        );
      }
    });

    const hasMore = sortedConversations.length > limit;
    const items = hasMore
      ? sortedConversations.slice(0, limit)
      : sortedConversations;
    const nextCursor = hasMore ? items[items.length - 1].id : undefined;

    const conversationDtos = await Promise.all(
      items.map(async (conv) => await this.mapConversationToDto(conv, userId)),
    );

    // Filter out conversations where the other participant is deleted (only for DIRECT conversations without messages)
    // This helps clean up conversations with deleted users that never had any interaction
    const filteredConversations = conversationDtos.filter((dto) => {
      // Keep all group conversations
      if (dto.type !== ConversationTypeDto.DIRECT) {
        return true;
      }

      // Keep direct conversations that have messages (preserve history)
      if (dto.lastMessage) {
        return true;
      }

      // Keep direct conversations with active users
      // Filter out only those with deleted users AND no messages
      if (dto.name === 'Deleted User') {
        this.logger.debug(
          `Filtering out empty conversation ${dto.id} with deleted user`,
        );
        return false;
      }

      return true;
    });

    this.logger.debug(
      `[DEBUG] Mapped ${conversationDtos.length} conversation DTOs, filtered to ${filteredConversations.length}`,
    );
    filteredConversations.forEach((dto, index) => {
      this.logger.debug(
        `[DEBUG] DTO ${index}: id=${dto.id}, name="${dto.name}", lastMessage=${dto.lastMessage ? `"${dto.lastMessage.content}"` : 'null'}, unreadCount=${dto.unreadCount}`,
      );
    });

    return {
      conversations: filteredConversations,
      hasMore,
      nextCursor,
    };
  }

  /**
   * Get messages in a conversation
   */
  async getMessages(
    userId: string,
    dto: GetMessagesDto,
  ): Promise<MessageListDto> {
    // Check permissions
    await this.checkConversationPermission(userId, dto.conversationId);

    const limit = Math.min(dto.limit ?? 50, 100);
    let cursor: Date | undefined;

    if (dto.cursor) {
      const cursorMessage = await this.prisma.message.findUnique({
        where: { id: dto.cursor },
      });
      cursor = cursorMessage?.createdAt;
    }

    const messages = await this.prisma.message.findMany({
      where: {
        conversationId: dto.conversationId,
        deletedAt: null,
        ...(dto.messageType && { type: dto.messageType as MessageType }),
        ...(cursor && { createdAt: { lt: cursor } }),
      },
      include: {
        media: true,
        reactions: true,
        replyTo: { include: { media: true } },
        forwardedFrom: { include: { media: true } },
        deliveryStatus: {
          where: { userId },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
    });

    const hasMore = messages.length > limit;
    const items = hasMore ? messages.slice(0, limit) : messages;
    const nextCursor = hasMore ? items[items.length - 1].id : undefined;

    const messageDtos = await Promise.all(
      items.map(async (msg) => await this.mapMessageToDto(msg)),
    );

    return {
      messages: messageDtos.reverse(), // Reverse for chronological order
      hasMore,
      nextCursor,
    };
  }

  // ============================================================
  // TYPING INDICATORS
  // ============================================================

  /**
   * Set typing indicator
   */
  async setTypingIndicator(
    userId: string,
    dto: SetTypingIndicatorDto,
  ): Promise<{ success: boolean }> {
    // Check permissions
    await this.checkConversationPermission(userId, dto.conversationId);

    if (dto.isTyping) {
      // Create or update typing indicator
      await this.prisma.typingIndicator.upsert({
        where: {
          conversationId_userId: {
            conversationId: dto.conversationId,
            userId,
          },
        },
        create: {
          conversationId: dto.conversationId,
          userId,
          isTyping: true,
        },
        update: {
          isTyping: true,
          updatedAt: new Date(),
        },
      });
    } else {
      // Remove typing indicator
      await this.prisma.typingIndicator.deleteMany({
        where: {
          conversationId: dto.conversationId,
          userId,
        },
      });
    }

    // Emit real-time event
    await this.emitConversationEvent('typing_indicator', dto.conversationId, {
      userId,
      isTyping: dto.isTyping,
    });

    return { success: true };
  }

  // ============================================================
  // HELPER METHODS
  // ============================================================

  /**
   * Get unread message count for a user in a conversation
   */
  private async getUnreadMessageCount(
    conversationId: string,
    userId?: string,
  ): Promise<number> {
    if (!userId) return 0;

    try {
      // Get the participant's last read message info
      const participant = await this.prisma.conversationParticipant.findUnique({
        where: {
          conversationId_userId: {
            conversationId,
            userId,
          },
        },
      });

      if (!participant) return 0;

      // Count messages after the last read message or last read timestamp
      const unreadCount = await this.prisma.message.count({
        where: {
          conversationId,
          senderId: { not: userId }, // Don't count own messages
          deletedAt: null,
          AND: [
            participant.lastReadMessageId
              ? {
                  createdAt: {
                    gt: await this.prisma.message
                      .findUnique({
                        where: { id: participant.lastReadMessageId },
                        select: { createdAt: true },
                      })
                      .then((msg) => msg?.createdAt ?? new Date(0)),
                  },
                }
              : participant.lastReadAt
                ? {
                    createdAt: {
                      gt: participant.lastReadAt,
                    },
                  }
                : {
                    // If no read info, count all messages
                    id: { not: undefined },
                  },
          ],
        },
      });

      return unreadCount;
    } catch (error) {
      this.logger.error(
        `Error calculating unread count for conversation ${conversationId}:`,
        error,
      );
      return 0;
    }
  }

  private async createSystemMessage(
    conversationId: string,
    content: string,
    type: MessageTypeDto,
  ): Promise<void> {
    await this.prisma.message.create({
      data: {
        conversationId,
        senderId: 'system', // Special system sender ID
        content,
        type: type as MessageType,
        isSystemMessage: true,
        // Store metadata in a JSON field if needed
      },
    });
  }

  private async emitConversationEvent(
    eventType: string,
    conversationId: string,
    data: Record<string, unknown>,
  ): Promise<void> {
    try {
      // Get all active participants in the conversation
      const participants = await this.prisma.conversationParticipant.findMany({
        where: {
          conversationId,
          isActive: true,
        },
        select: { userId: true },
      });

      const userIds = participants.map((p) => p.userId);

      await this.microserviceClient.sendAndWrap(
        this.socketService,
        SOCKET_PATTERNS.SOCKET_EMIT_SOCIAL_EVENT,
        {
          eventType,
          eventData: { ...data, conversationId },
          targetUserIds: userIds,
        },
        { operation: `emit conversation event: ${eventType}` },
      );
    } catch (error) {
      this.logger.error(
        `Failed to emit conversation event ${eventType}:`,
        error,
      );
    }
  }

  private async notifyConversationParticipants(
    conversationId: string,
    senderId: string,
    notificationType: string,
    message: string,
    data: Record<string, unknown>,
  ): Promise<void> {
    try {
      const participants = await this.prisma.conversationParticipant.findMany({
        where: {
          conversationId,
          isActive: true,
          notifications: true,
          userId: { not: senderId },
        },
        include: {
          conversation: true,
        },
      });

      // Check user-specific notification settings
      const settings = await this.prisma.conversationSettings.findMany({
        where: {
          conversationId,
          userId: { in: participants.map((p) => p.userId) },
          OR: [{ isMuted: false }, { muteUntil: { lt: new Date() } }],
        },
      });

      const unmutedUserIds = new Set(settings.map((s) => s.userId));

      for (const participant of participants) {
        if (
          unmutedUserIds.has(participant.userId) ||
          unmutedUserIds.size === 0
        ) {
          await this.microserviceClient.sendAndWrap(
            this.notificationService,
            NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
            {
              userId: participant.userId,
              type: notificationType,
              title: 'New Message',
              message,
              data: {
                ...data,
                conversationId,
                conversationType: participant.conversation.type,
              },
              sourceUserId: senderId,
              sourceType: 'message',
              sourceId: conversationId,
            },
            { operation: 'send message notification' },
          );
        }
      }
    } catch (error) {
      this.logger.error('Failed to send conversation notifications:', error);
    }
  }

  private async notifyGroupMembers(
    conversationId: string,
    userIds: string[],
    notificationType: string,
    message: string,
    data: Record<string, unknown>,
  ): Promise<void> {
    try {
      for (const userId of userIds) {
        await this.microserviceClient.sendAndWrap(
          this.notificationService,
          NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
          {
            userId,
            type: notificationType,
            title: 'Group Update',
            message,
            data: { ...data, conversationId },
            sourceType: 'group',
            sourceId: conversationId,
          },
          { operation: 'send group notification' },
        );
      }
    } catch (error) {
      this.logger.error('Failed to send group notifications:', error);
    }
  }

  private async mapConversationToDto(
    conversation: Conversation & {
      participants: ConversationParticipant[];
      messages?: (Message & { media: MessageMedia[] })[];
    },
    currentUserId?: string,
  ): Promise<ConversationDto> {
    const lastMessage = conversation.messages?.[0];

    // For direct conversations, get participant user details
    let conversationName = conversation.name;
    let conversationImageUrl = conversation.imageUrl;
    let otherUserSlug: string | undefined;

    if (conversation.type === ConversationType.DIRECT && !conversationName) {
      // Find the other participant (not the current user)
      const otherParticipant = conversation.participants.find(
        (p) => p.userId !== currentUserId,
      );

      if (otherParticipant) {
        try {
          const otherUser =
            await this.microserviceClient.sendAndUnwrap<UserResponseDto>(
              this.userService,
              USER_PATTERNS.USER_FIND_BY_ID,
              otherParticipant.userId,
              { operation: 'get participant user info' },
            );

          conversationName =
            otherUser.nickname ??
            otherUser.email?.split('@')[0] ??
            'Unknown User';
          conversationImageUrl =
            otherUser.profile?.profilePictureUrl ?? conversationImageUrl;
          otherUserSlug = otherUser.slug;
        } catch {
          this.logger.debug(
            `User not found for participant ${otherParticipant.userId} (likely deleted)`,
          );
          conversationName = 'Deleted User';
          conversationImageUrl = null;
        }
      }
    }

    return {
      id: conversation.id,
      type: conversation.type as ConversationTypeDto,
      name: conversationName ?? undefined,
      description: conversation.description ?? undefined,
      imageUrl: conversationImageUrl ?? undefined,
      privacy: conversation.privacy as GroupPrivacyDto,
      maxMembers: conversation.maxMembers ?? undefined,
      allowInvites: conversation.allowInvites,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
      lastMessageAt: conversation.lastMessageAt ?? undefined,
      participants: conversation.participants.map((p) =>
        this.mapParticipantToDto(
          p,
          conversation.type === ConversationType.DIRECT &&
            p.userId !== currentUserId
            ? otherUserSlug
            : undefined,
        ),
      ),
      lastMessage: lastMessage
        ? await this.mapMessageToDto(lastMessage)
        : undefined,
      // Calculate unread count for this user
      unreadCount: await this.getUnreadMessageCount(
        conversation.id,
        currentUserId,
      ),
    };
  }

  private mapParticipantToDto(
    participant: ConversationParticipant,
    slug?: string,
  ): ConversationParticipantDto {
    return {
      id: participant.id,
      userId: participant.userId,
      slug,
      role: participant.role
        ? (participant.role as GroupMemberRoleDto)
        : undefined,
      isActive: participant.isActive,
      canSendMessages: participant.canSendMessages,
      notifications: participant.notifications,
      lastReadAt: participant.lastReadAt ?? undefined,
      lastReadMessageId: participant.lastReadMessageId ?? undefined,
      joinedAt: participant.joinedAt,
      leftAt: participant.leftAt ?? undefined,
      invitedBy: participant.invitedBy ?? undefined,
    };
  }

  private async mapMessageToDto(
    message: Message & {
      media?: MessageMedia[];
      reactions?: Array<{
        userId: string;
        reactionType: string;
        createdAt: Date;
      }>;
      replyTo?: (Message & { media?: MessageMedia[] }) | null;
      forwardedFrom?: (Message & { media?: MessageMedia[] }) | null;
      deliveryStatus?: Array<{
        userId: string;
        status: string;
        readAt?: Date | null;
      }>;
    },
  ): Promise<MessageDtoType> {
    // Get sender information
    let senderName = 'Unknown User';
    let senderAvatar: string | undefined;

    if (message.senderId !== 'system') {
      try {
        const sender =
          await this.microserviceClient.sendAndUnwrap<UserResponseDto>(
            this.userService,
            USER_PATTERNS.USER_FIND_BY_ID,
            message.senderId,
            { operation: 'get message sender info' },
          );

        senderName =
          sender.nickname ?? sender.email?.split('@')[0] ?? 'Unknown User';
        senderAvatar = sender.profile?.profilePictureUrl;
      } catch (error) {
        this.logger.warn(
          `Failed to get sender info for message ${message.id}:`,
          error,
        );
        // User is deleted or not found - show a friendly message
        senderName = 'Deleted User';
        senderAvatar = undefined;
      }
    } else {
      senderName = 'System';
    }
    return {
      id: message.id,
      conversationId: message.conversationId,
      senderId: message.senderId,
      senderName,
      senderAvatar,
      content: message.content ?? undefined,
      type: message.type as MessageTypeDto,
      isEdited: message.isEdited,
      editedAt: message.editedAt ?? undefined,
      deletedAt: message.deletedAt ?? undefined,
      isSystemMessage: message.isSystemMessage,
      replyToId: message.replyToId ?? undefined,
      replyTo: message.replyTo
        ? await this.mapMessageToDto(message.replyTo)
        : undefined,
      forwardedFromId: message.forwardedFromId ?? undefined,
      forwardedFrom: message.forwardedFrom
        ? await this.mapMessageToDto(message.forwardedFrom)
        : undefined,
      createdAt: message.createdAt,
      updatedAt: message.updatedAt,
      media:
        message.media?.map((m) => ({
          fileKey: m.fileKey,
          url: m.url,
          filename: m.filename,
          mimeType: m.mimeType,
          fileSize: m.fileSize,
          width: m.width ?? undefined,
          height: m.height ?? undefined,
          duration: m.duration ?? undefined,
          thumbnail: m.thumbnail ?? undefined,
          order: m.order,
        })) ?? [],
      reactions: message.reactions?.map((r) => ({
        userId: r.userId,
        reactionType: r.reactionType,
        createdAt: r.createdAt,
      })),
      deliveryStatus: message.deliveryStatus?.map((ds) => ({
        userId: ds.userId,
        status: ds.status as MessageStatusDto,
        readAt: ds.readAt ?? undefined,
      })),
    };
  }

  // ============================================================
  // ADMIN CONVERSATIONS
  // ============================================================

  async createAdminConversation(
    userId: string,
    dto: CreateAdminConversationDto,
  ): Promise<AdminConversationDto> {
    this.logger.log(`User ${userId} creating admin conversation`);

    const activeConversation = await this.prisma.adminConversation.findFirst({
      where: {
        userId,
        status: {
          in: [
            AdminConversationStatus.OPEN,
            AdminConversationStatus.IN_PROGRESS,
            AdminConversationStatus.WAITING_USER,
          ],
        },
      },
      include: { conversation: true },
    });

    if (activeConversation && activeConversation.conversation) {
      this.logger.log(
        `Reusing active conversation ${activeConversation.conversationId} for user ${userId}`,
      );
      return await this.mapAdminConversationToDto(activeConversation);
    }

    const conversation = await this.prisma.conversation.create({
      data: {
        type: ConversationType.DIRECT,
        category: 'admin_support',
        participants: {
          create: [{ userId, isActive: true, canSendMessages: true }],
        },
        adminConversation: {
          create: {
            userId,
            adminId: null,
            category: dto.category as AdminConversationCategory,
            status: AdminConversationStatus.OPEN,
            priority: AdminConversationPriority.MEDIUM,
          },
        },
      },
      include: {
        participants: true,
        adminConversation: true,
      },
    });

    if (dto.initialMessage?.trim()) {
      const message = await this.prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId: userId,
          content: dto.initialMessage.trim(),
          type: MessageType.TEXT,
        },
      });

      await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: { lastMessageAt: new Date() },
      });

      const messageDto = await this.mapMessageToDto(message);
      await this.emitConversationEvent('message_received', conversation.id, {
        message: messageDto,
      });
    }

    await this.emitConversationEvent(
      'admin_conversation_created',
      conversation.id,
      {
        adminConversation: await this.mapAdminConversationToDto(
          conversation.adminConversation!,
        ),
      },
    );

    return await this.mapAdminConversationToDto(
      conversation.adminConversation!,
    );
  }

  async getUserActiveAdminConversation(
    userId: string,
  ): Promise<AdminConversationDto | null> {
    const activeConversation = await this.prisma.adminConversation.findFirst({
      where: {
        userId,
        status: {
          in: [
            AdminConversationStatus.OPEN,
            AdminConversationStatus.IN_PROGRESS,
            AdminConversationStatus.WAITING_USER,
          ],
        },
      },
      include: { conversation: true },
    });

    if (!activeConversation) {
      return null;
    }

    return await this.mapAdminConversationToDto(activeConversation);
  }

  async userCloseOwnConversation(userId: string): Promise<void> {
    const activeConversation = await this.prisma.adminConversation.findFirst({
      where: {
        userId,
        status: {
          in: [
            AdminConversationStatus.OPEN,
            AdminConversationStatus.IN_PROGRESS,
            AdminConversationStatus.WAITING_USER,
          ],
        },
      },
    });

    if (!activeConversation) {
      throw new NotFoundException('No active conversation to close');
    }

    await this.prisma.adminConversation.update({
      where: { id: activeConversation.id },
      data: {
        status: AdminConversationStatus.RESOLVED,
        resolvedAt: new Date(),
      },
    });

    this.logger.log(
      `User ${userId} closed their own conversation ${activeConversation.conversationId}`,
    );
  }

  async getUserAdminConversations(
    userId: string,
  ): Promise<AdminConversationListDto> {
    const conversations = await this.prisma.adminConversation.findMany({
      where: { userId },
      include: {
        conversation: {
          include: {
            participants: true,
            messages: {
              take: 1,
              orderBy: { createdAt: 'desc' },
              where: { deletedAt: null },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      conversations: await Promise.all(
        conversations.map((conv) => this.mapAdminConversationToDto(conv)),
      ),
      hasMore: false,
      nextCursor: null,
    };
  }

  async getPendingAdminConversationsCount(): Promise<{ count: number }> {
    const count = await this.prisma.adminConversation.count({
      where: {
        status: {
          in: [
            AdminConversationStatus.OPEN,
            AdminConversationStatus.IN_PROGRESS,
          ],
        },
      },
    });

    return { count };
  }

  async getAdminConversation(
    conversationId: string,
  ): Promise<AdminConversationDto> {
    const adminConversation = await this.prisma.adminConversation.findUnique({
      where: { conversationId },
      include: {
        conversation: {
          include: {
            participants: true,
          },
        },
      },
    });

    if (!adminConversation) {
      throw new NotFoundException('Admin conversation not found');
    }

    return await this.mapAdminConversationToDto(adminConversation);
  }

  async getAdminConversations(
    dto: GetAdminConversationsDto,
  ): Promise<AdminConversationListDto> {
    const { status, category, adminId, limit = 20, cursor } = dto;

    const where: Prisma.AdminConversationWhereInput = {
      ...(status && { status: status as AdminConversationStatus }),
      ...(category && { category: category as AdminConversationCategory }),
      ...(adminId && { adminId }),
    };

    const conversations = await this.prisma.adminConversation.findMany({
      where,
      include: {
        conversation: {
          include: {
            participants: true,
            messages: {
              take: 1,
              orderBy: { createdAt: 'desc' },
              where: { deletedAt: null },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit + 1,
      ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    });

    const hasMore = conversations.length > limit;
    const items = hasMore ? conversations.slice(0, limit) : conversations;

    return {
      conversations: await Promise.all(
        items.map((conv) => this.mapAdminConversationToDto(conv)),
      ),
      hasMore,
      nextCursor: hasMore ? items[items.length - 1].id : null,
    };
  }

  async updateAdminConversation(
    conversationId: string,
    dto: UpdateAdminConversationDto,
  ): Promise<AdminConversationDto> {
    const previousAdminConversation =
      await this.prisma.adminConversation.findUnique({
        where: { conversationId },
      });

    const adminConversation = await this.prisma.adminConversation.update({
      where: { conversationId },
      data: {
        ...(dto.adminId !== undefined && { adminId: dto.adminId }),
        ...(dto.status && { status: dto.status as AdminConversationStatus }),
        ...(dto.priority && {
          priority: dto.priority as AdminConversationPriority,
        }),
        ...(dto.status === AdminConversationStatusDto.RESOLVED && {
          resolvedAt: new Date(),
        }),
      },
      include: {
        conversation: {
          include: {
            participants: true,
          },
        },
      },
    });

    await this.emitConversationEvent(
      'admin_conversation_updated',
      conversationId,
      {
        adminConversation:
          await this.mapAdminConversationToDto(adminConversation),
      },
    );

    // Notify user if status changed to RESOLVED or CLOSED
    if (
      dto.status &&
      previousAdminConversation &&
      previousAdminConversation.status !== dto.status &&
      (dto.status === AdminConversationStatusDto.RESOLVED ||
        dto.status === AdminConversationStatusDto.CLOSED)
    ) {
      const statusLabel =
        dto.status === AdminConversationStatusDto.RESOLVED
          ? 'resolved'
          : 'closed';

      await this.microserviceClient.sendAndWrap(
        this.notificationService,
        NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
        {
          userId: adminConversation.userId,
          type: NotificationType.ADMIN_CONVERSATION_STATUS_CHANGED,
          title: 'Support Conversation Updated',
          message: `Your support conversation has been ${statusLabel}`,
          data: {
            conversationId,
            status: dto.status,
            category: adminConversation.category,
          },
          sourceType: 'admin_conversation_status',
          sourceId: adminConversation.id,
        },
        { operation: 'send admin conversation status change notification' },
      );
    }

    return await this.mapAdminConversationToDto(adminConversation);
  }

  private async mapAdminConversationToDto(
    adminConversation: AdminConversation & {
      conversation?: Conversation & {
        participants?: ConversationParticipant[];
      };
    },
  ): Promise<AdminConversationDto> {
    const result: AdminConversationDto = {
      id: adminConversation.id,
      conversationId: adminConversation.conversationId,
      adminId: adminConversation.adminId,
      userId: adminConversation.userId,
      category: adminConversation.category as AdminConversationCategoryDto,
      status: adminConversation.status as AdminConversationStatusDto,
      priority: adminConversation.priority as AdminConversationPriorityDto,
      createdAt: adminConversation.createdAt,
      updatedAt: adminConversation.updatedAt,
      resolvedAt: adminConversation.resolvedAt,
    };

    try {
      const user = await this.microserviceClient.sendAndUnwrap<UserResponseDto>(
        this.userService,
        USER_PATTERNS.USER_FIND_BY_ID,
        adminConversation.userId,
        { operation: 'get user info for admin conversation' },
      );

      result.userName = user.nickname;
      result.userEmail = user.email;
      result.userAvatar = user.profile?.profilePictureUrl;
    } catch (error) {
      this.logger.warn(
        `Failed to fetch user info for admin conversation: ${error}`,
      );
    }

    if (adminConversation.conversation?.participants) {
      result.conversation = await this.mapConversationToDto(
        adminConversation.conversation as Conversation & {
          participants: ConversationParticipant[];
        },
        adminConversation.userId,
      );
    }

    return result;
  }
}
