import {
  AddGroupMembersDto,
  BaseResponseDto,
  ConversationDto,
  ConversationListDto,
  ConversationParticipantDto,
  CreateDirectConversationDto,
  CreateGroupConversationDto,
  DeleteMessageDto,
  EditMessageDto,
  GetConversationsDto,
  GetMessagesDto,
  LeaveConversationDto,
  MarkMessagesReadDto,
  MessageDto,
  MessageListDto,
  ReactToMessageDto,
  SearchMessagesDto,
  SendMessageDto,
  SetTypingIndicatorDto,
  UpdateConversationSettingsDto,
  UpdateGroupConversationDto,
  UpdateMemberRoleDto,
} from '@app/common';
import {
  AdminConversationDto,
  AdminConversationListDto,
  CreateAdminConversationDto,
  GetAdminConversationsDto,
  UpdateAdminConversationDto,
} from '@app/common/dto/messaging/messaging.dto';
import { MESSAGING_PATTERNS } from '@app/microservices';
import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { MessagingService } from './messaging.service';

@Controller()
export class MessagingController {
  private readonly logger = new Logger(MessagingController.name);

  constructor(private readonly messagingService: MessagingService) {}

  // ============================================================
  // DIRECT CONVERSATIONS
  // ============================================================

  @MessagePattern(MESSAGING_PATTERNS.CONVERSATION_CREATE_DIRECT)
  async createDirectConversation(
    @Payload() payload: CreateDirectConversationDto & { userId: string },
  ): Promise<BaseResponseDto<ConversationDto>> {
    try {
      this.logger.log(
        `Creating direct conversation for user ${payload.userId}`,
      );

      const { userId, ...dto } = payload;
      const conversation = await this.messagingService.createDirectConversation(
        userId,
        dto,
      );

      return {
        success: true,
        data: conversation,
        message: 'Direct conversation created successfully',
      };
    } catch (error) {
      this.logger.error('Error creating direct conversation:', error);
      return {
        success: false,
        message: 'Failed to create direct conversation',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================
  // GROUP CONVERSATIONS
  // ============================================================

  @MessagePattern(MESSAGING_PATTERNS.CONVERSATION_CREATE_GROUP)
  async createGroupConversation(
    @Payload() payload: CreateGroupConversationDto & { userId: string },
  ): Promise<BaseResponseDto<ConversationDto>> {
    try {
      this.logger.log(`Creating group conversation for user ${payload.userId}`);

      const { userId, ...dto } = payload;
      const conversation = await this.messagingService.createGroupConversation(
        userId,
        dto,
      );

      return {
        success: true,
        data: conversation,
        message: 'Group conversation created successfully',
      };
    } catch (error) {
      this.logger.error('Error creating group conversation:', error);
      return {
        success: false,
        message: 'Failed to create group conversation',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.CONVERSATION_UPDATE_GROUP)
  async updateGroupConversation(
    @Payload() payload: UpdateGroupConversationDto & { userId: string },
  ): Promise<BaseResponseDto<ConversationDto>> {
    try {
      this.logger.log(`Updating group conversation ${payload.conversationId}`);

      const { userId, ...dto } = payload;
      const conversation = await this.messagingService.updateGroupConversation(
        userId,
        dto,
      );

      return {
        success: true,
        data: conversation,
        message: 'Group conversation updated successfully',
      };
    } catch (error) {
      this.logger.error('Error updating group conversation:', error);
      return {
        success: false,
        message: 'Failed to update group conversation',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.GROUP_ADD_MEMBERS)
  async addGroupMembers(
    @Payload() payload: AddGroupMembersDto & { userId: string },
  ): Promise<BaseResponseDto<ConversationParticipantDto[]>> {
    try {
      this.logger.log(`Adding members to group ${payload.conversationId}`);

      const { userId, ...dto } = payload;
      const participants = await this.messagingService.addGroupMembers(
        userId,
        dto,
      );

      return {
        success: true,
        data: participants,
        message: 'Members added successfully',
      };
    } catch (error) {
      this.logger.error('Error adding group members:', error);
      return {
        success: false,
        message: 'Failed to add members',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.GROUP_REMOVE_MEMBER)
  async removeGroupMember(
    @Payload()
    payload: {
      conversationId: string;
      userId: string;
      requesterId: string;
    },
  ): Promise<BaseResponseDto<{ success: boolean; message: string }>> {
    try {
      this.logger.log(`Removing member from group ${payload.conversationId}`);

      const { requesterId, conversationId, userId } = payload;
      const result = await this.messagingService.removeGroupMember(
        requesterId,
        { conversationId, userId },
      );

      return {
        success: true,
        data: result,
        message: result.message,
      };
    } catch (error) {
      this.logger.error('Error removing group member:', error);
      return {
        success: false,
        message: 'Failed to remove member',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.GROUP_UPDATE_MEMBER_ROLE)
  updateMemberRole(
    @Payload() payload: UpdateMemberRoleDto & { userId: string },
  ): Promise<BaseResponseDto<{ success: boolean; message: string }>> {
    try {
      this.logger.log(
        `Updating member role in group ${payload.conversationId}`,
      );

      // This method is not implemented in the service yet, so let's add it
      return Promise.resolve({
        success: false,
        message: 'Update member role functionality not yet implemented',
        error: 'Not implemented',
      });
    } catch (error) {
      this.logger.error('Error updating member role:', error);
      return Promise.resolve({
        success: false,
        message: 'Failed to update member role',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.CONVERSATION_LEAVE)
  async leaveConversation(
    @Payload() payload: LeaveConversationDto & { userId: string },
  ): Promise<BaseResponseDto<{ success: boolean; message: string }>> {
    try {
      this.logger.log(
        `User ${payload.userId} leaving conversation ${payload.conversationId}`,
      );

      const { userId, ...dto } = payload;
      const result = await this.messagingService.removeGroupMember(userId, {
        conversationId: dto.conversationId,
        userId, // Remove self
      });

      return {
        success: true,
        data: result,
        message: result.message,
      };
    } catch (error) {
      this.logger.error('Error leaving conversation:', error);
      return {
        success: false,
        message: 'Failed to leave conversation',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================
  // MESSAGES
  // ============================================================

  @MessagePattern(MESSAGING_PATTERNS.MESSAGE_SEND)
  async sendMessage(
    @Payload() payload: SendMessageDto & { userId: string },
  ): Promise<BaseResponseDto<MessageDto>> {
    try {
      this.logger.log(
        `Sending message to conversation ${payload.conversationId}`,
      );

      const { userId, ...dto } = payload;
      const message = await this.messagingService.sendMessage(userId, dto);

      return {
        success: true,
        data: message,
        message: 'Message sent successfully',
      };
    } catch (error) {
      this.logger.error('Error sending message:', error);
      return {
        success: false,
        message: 'Failed to send message',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.MESSAGE_EDIT)
  async editMessage(
    @Payload() payload: EditMessageDto & { userId: string },
  ): Promise<BaseResponseDto<MessageDto>> {
    try {
      this.logger.log(`Editing message ${payload.messageId}`);

      const { userId, ...dto } = payload;
      const message = await this.messagingService.editMessage(userId, dto);

      return {
        success: true,
        data: message,
        message: 'Message edited successfully',
      };
    } catch (error) {
      this.logger.error('Error editing message:', error);
      return {
        success: false,
        message: 'Failed to edit message',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.MESSAGE_DELETE)
  async deleteMessage(
    @Payload() payload: DeleteMessageDto & { userId: string },
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    try {
      this.logger.log(`Deleting message ${payload.messageId}`);

      const { userId, ...dto } = payload;
      const result = await this.messagingService.deleteMessage(userId, dto);

      return {
        success: true,
        data: result,
        message: 'Message deleted successfully',
      };
    } catch (error) {
      this.logger.error('Error deleting message:', error);
      return {
        success: false,
        message: 'Failed to delete message',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.MESSAGE_REACT)
  async reactToMessage(
    @Payload() payload: ReactToMessageDto & { userId: string },
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    try {
      this.logger.log(`Reacting to message ${payload.messageId}`);

      const { userId, ...dto } = payload;
      const result = await this.messagingService.reactToMessage(userId, dto);

      return {
        success: true,
        data: result,
        message: 'Reaction added successfully',
      };
    } catch (error) {
      this.logger.error('Error reacting to message:', error);
      return {
        success: false,
        message: 'Failed to react to message',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.MESSAGES_MARK_READ)
  async markMessagesRead(
    @Payload() payload: MarkMessagesReadDto & { userId: string },
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    try {
      this.logger.log(
        `Marking messages as read in conversation ${payload.conversationId}`,
      );

      const { userId, ...dto } = payload;
      const result = await this.messagingService.markMessagesRead(userId, dto);

      return {
        success: true,
        data: result,
        message: 'Messages marked as read',
      };
    } catch (error) {
      this.logger.error('Error marking messages as read:', error);
      return {
        success: false,
        message: 'Failed to mark messages as read',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================
  // QUERIES
  // ============================================================

  @MessagePattern(MESSAGING_PATTERNS.CONVERSATION_LIST)
  async getConversations(
    @Payload() payload: GetConversationsDto & { userId: string },
  ): Promise<BaseResponseDto<ConversationListDto>> {
    try {
      this.logger.log(`Getting conversations for user ${payload.userId}`);

      const { userId, ...dto } = payload;
      const conversations = await this.messagingService.getConversations(
        userId,
        dto,
      );

      return {
        success: true,
        data: conversations,
        message: 'Conversations retrieved successfully',
      };
    } catch (error) {
      this.logger.error('Error getting conversations:', error);
      return {
        success: false,
        message: 'Failed to retrieve conversations',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.MESSAGES_GET)
  async getMessages(
    @Payload() payload: GetMessagesDto & { userId: string },
  ): Promise<BaseResponseDto<MessageListDto>> {
    try {
      this.logger.log(
        `Getting messages for conversation ${payload.conversationId}`,
      );

      const { userId, ...dto } = payload;
      const messages = await this.messagingService.getMessages(userId, dto);

      return {
        success: true,
        data: messages,
        message: 'Messages retrieved successfully',
      };
    } catch (error) {
      this.logger.error('Error getting messages:', error);
      return {
        success: false,
        message: 'Failed to retrieve messages',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.MESSAGES_SEARCH)
  searchMessages(
    @Payload() payload: SearchMessagesDto & { userId: string },
  ): Promise<BaseResponseDto<MessageListDto>> {
    try {
      this.logger.log(
        `Searching messages in conversation ${payload.conversationId}`,
      );

      // This method is not implemented in the service yet
      return Promise.resolve({
        success: false,
        message: 'Message search functionality not yet implemented',
        error: 'Not implemented',
      });
    } catch (error) {
      this.logger.error('Error searching messages:', error);
      return Promise.resolve({
        success: false,
        message: 'Failed to search messages',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // ============================================================
  // TYPING INDICATORS
  // ============================================================

  @MessagePattern(MESSAGING_PATTERNS.TYPING_SET)
  async setTypingIndicator(
    @Payload() payload: SetTypingIndicatorDto & { userId: string },
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    try {
      this.logger.log(`Setting typing indicator for user ${payload.userId}`);

      const { userId, ...dto } = payload;
      const result = await this.messagingService.setTypingIndicator(
        userId,
        dto,
      );

      return {
        success: true,
        data: result,
        message: 'Typing indicator updated',
      };
    } catch (error) {
      this.logger.error('Error setting typing indicator:', error);
      return {
        success: false,
        message: 'Failed to update typing indicator',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  // ============================================================
  // SETTINGS (Not yet implemented in service)
  // ============================================================

  @MessagePattern(MESSAGING_PATTERNS.CONVERSATION_SETTINGS_UPDATE)
  updateConversationSettings(
    @Payload() payload: UpdateConversationSettingsDto & { userId: string },
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    try {
      this.logger.log(
        `Updating conversation settings for ${payload.conversationId}`,
      );

      // This method is not implemented in the service yet
      return Promise.resolve({
        success: false,
        message: 'Conversation settings functionality not yet implemented',
        error: 'Not implemented',
      });
    } catch (error) {
      this.logger.error('Error updating conversation settings:', error);
      return Promise.resolve({
        success: false,
        message: 'Failed to update conversation settings',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.CONVERSATION_SETTINGS_GET)
  getConversationSettings(
    @Payload() payload: { conversationId: string; userId: string },
  ): Promise<BaseResponseDto<unknown>> {
    try {
      this.logger.log(
        `Getting conversation settings for ${payload.conversationId}`,
      );

      // This method is not implemented in the service yet
      return Promise.resolve({
        success: false,
        data: null,
        message: 'Conversation settings functionality not yet implemented',
        error: 'Not implemented',
      });
    } catch (error) {
      this.logger.error('Error getting conversation settings:', error);
      return Promise.resolve({
        success: false,
        data: null,
        message: 'Failed to get conversation settings',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  // ============================================================
  // ADMIN CONVERSATIONS
  // ============================================================

  @MessagePattern(MESSAGING_PATTERNS.ADMIN_CONVERSATION_CREATE)
  async createAdminConversation(
    @Payload() payload: CreateAdminConversationDto & { userId: string },
  ): Promise<BaseResponseDto<AdminConversationDto>> {
    try {
      const { userId, ...dto } = payload;
      const adminConversation =
        await this.messagingService.createAdminConversation(userId, dto);

      return {
        success: true,
        data: adminConversation,
        message: 'Admin conversation created successfully',
      };
    } catch (error) {
      this.logger.error('Error creating admin conversation:', error);
      return {
        success: false,
        message: 'Failed to create admin conversation',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.ADMIN_CONVERSATION_GET)
  async getAdminConversation(
    @Payload() payload: { conversationId: string },
  ): Promise<BaseResponseDto<AdminConversationDto>> {
    try {
      const adminConversation =
        await this.messagingService.getAdminConversation(
          payload.conversationId,
        );

      return {
        success: true,
        data: adminConversation,
      };
    } catch (error) {
      this.logger.error('Error getting admin conversation:', error);
      return {
        success: false,
        message: 'Failed to get admin conversation',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.ADMIN_CONVERSATION_GET_USER_ACTIVE)
  async getUserActiveAdminConversation(
    @Payload() payload: { userId: string },
  ): Promise<BaseResponseDto<AdminConversationDto | null>> {
    try {
      const adminConversation =
        await this.messagingService.getUserActiveAdminConversation(
          payload.userId,
        );

      return {
        success: true,
        data: adminConversation,
      };
    } catch (error) {
      this.logger.error('Error getting user active admin conversation:', error);
      return {
        success: false,
        message: 'Failed to get user active admin conversation',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.ADMIN_CONVERSATION_USER_CLOSE)
  async userCloseOwnConversation(
    @Payload() payload: { userId: string },
  ): Promise<BaseResponseDto<void>> {
    try {
      await this.messagingService.userCloseOwnConversation(payload.userId);

      return {
        success: true,
        message: 'Conversation closed successfully',
      };
    } catch (error) {
      this.logger.error('Error closing user conversation:', error);
      return {
        success: false,
        message: 'Failed to close conversation',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.ADMIN_CONVERSATION_USER_LIST)
  async getUserAdminConversations(
    @Payload() payload: { userId: string },
  ): Promise<BaseResponseDto<AdminConversationListDto>> {
    try {
      const conversations =
        await this.messagingService.getUserAdminConversations(payload.userId);

      return {
        success: true,
        data: conversations,
      };
    } catch (error) {
      this.logger.error('Error getting user admin conversations:', error);
      return {
        success: false,
        message: 'Failed to get conversations',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.ADMIN_CONVERSATION_LIST)
  async getAdminConversations(
    @Payload() dto: GetAdminConversationsDto,
  ): Promise<BaseResponseDto<AdminConversationListDto>> {
    try {
      const conversations =
        await this.messagingService.getAdminConversations(dto);

      return {
        success: true,
        data: conversations,
      };
    } catch (error) {
      this.logger.error('Error getting admin conversations:', error);
      return {
        success: false,
        message: 'Failed to get admin conversations',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.ADMIN_CONVERSATION_PENDING_COUNT)
  async getPendingAdminConversationsCount(): Promise<
    BaseResponseDto<{ count: number }>
  > {
    try {
      const result =
        await this.messagingService.getPendingAdminConversationsCount();

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      this.logger.error(
        'Error getting pending admin conversations count:',
        error,
      );
      return {
        success: false,
        message: 'Failed to get pending conversations count',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  @MessagePattern(MESSAGING_PATTERNS.ADMIN_CONVERSATION_UPDATE)
  async updateAdminConversation(
    @Payload()
    payload: UpdateAdminConversationDto & { conversationId: string },
  ): Promise<BaseResponseDto<AdminConversationDto>> {
    try {
      const { conversationId, ...dto } = payload;
      const adminConversation =
        await this.messagingService.updateAdminConversation(
          conversationId,
          dto,
        );

      return {
        success: true,
        data: adminConversation,
        message: 'Admin conversation updated successfully',
      };
    } catch (error) {
      this.logger.error('Error updating admin conversation:', error);
      return {
        success: false,
        message: 'Failed to update admin conversation',
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}
