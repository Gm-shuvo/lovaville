import {
  AddGroupMembersDto,
  BaseResponseDto,
  ConversationDto,
  ConversationListDto,
  ConversationParticipantDto,
  CreateDirectConversationDto,
  CreateGroupConversationDto,
  EditMessageDto,
  GetConversationsDto,
  GetMessagesDto,
  MarkMessagesReadDto,
  MessageDto,
  MessageListDto,
  MicroserviceClient,
  ReactToMessageDto,
  SearchMessagesDto,
  SendMessageDto,
  SetTypingIndicatorDto,
  UpdateConversationSettingsDto,
  UpdateGroupConversationDto,
  UpdateMemberRoleDto,
} from '@app/common';
import { MESSAGING_PATTERNS, MICROSERVICE_TOKENS } from '@app/microservices';
import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Logger,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { AuthenticatedRequest } from '../auth/interfaces/auth-request.interface';

@Controller('messaging')
@UseGuards(JwtGuard)
export class MessagingController {
  private readonly logger = new Logger(MessagingController.name);
  private readonly microserviceClient = new MicroserviceClient();

  constructor(
    @Inject(MICROSERVICE_TOKENS.SOCIAL_SERVICE)
    private readonly socialService: ClientProxy,
  ) {}

  // ============================================================
  // DIRECT CONVERSATIONS
  // ============================================================

  @Post('conversations/direct')
  async createDirectConversation(
    @Body() dto: CreateDirectConversationDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<ConversationDto>> {
    this.logger.log(`Creating direct conversation for user ${req.user.sub}`);

    return this.microserviceClient.sendAndWrap<ConversationDto>(
      this.socialService,
      MESSAGING_PATTERNS.CONVERSATION_CREATE_DIRECT,
      { ...dto, userId: req.user.sub },
      { operation: 'create direct conversation' },
    );
  }

  // ============================================================
  // GROUP CONVERSATIONS
  // ============================================================

  @Post('conversations/group')
  async createGroupConversation(
    @Body() dto: CreateGroupConversationDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<ConversationDto>> {
    this.logger.log(`Creating group conversation for user ${req.user.sub}`);

    return this.microserviceClient.sendAndWrap<ConversationDto>(
      this.socialService,
      MESSAGING_PATTERNS.CONVERSATION_CREATE_GROUP,
      { ...dto, userId: req.user.sub },
      { operation: 'create group conversation' },
    );
  }

  @Put('conversations/group/:conversationId')
  async updateGroupConversation(
    @Param('conversationId') conversationId: string,
    @Body() dto: Omit<UpdateGroupConversationDto, 'conversationId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<ConversationDto>> {
    this.logger.log(`Updating group conversation ${conversationId}`);

    return this.microserviceClient.sendAndWrap<ConversationDto>(
      this.socialService,
      MESSAGING_PATTERNS.CONVERSATION_UPDATE_GROUP,
      { ...dto, conversationId, userId: req.user.sub },
      { operation: 'update group conversation' },
    );
  }

  @Post('conversations/group/:conversationId/members')
  async addGroupMembers(
    @Param('conversationId') conversationId: string,
    @Body() dto: Omit<AddGroupMembersDto, 'conversationId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<ConversationParticipantDto[]>> {
    this.logger.log(`Adding members to group conversation ${conversationId}`);

    return this.microserviceClient.sendAndWrap<ConversationParticipantDto[]>(
      this.socialService,
      MESSAGING_PATTERNS.GROUP_ADD_MEMBERS,
      { ...dto, conversationId, userId: req.user.sub },
      { operation: 'add group members' },
    );
  }

  @Delete('conversations/group/:conversationId/members/:userId')
  async removeGroupMember(
    @Param('conversationId') conversationId: string,
    @Param('userId') userId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<{ success: boolean; message: string }>> {
    this.logger.log(
      `Removing member ${userId} from group conversation ${conversationId}`,
    );

    return this.microserviceClient.sendAndWrap<{
      success: boolean;
      message: string;
    }>(
      this.socialService,
      MESSAGING_PATTERNS.GROUP_REMOVE_MEMBER,
      { conversationId, userId, requesterId: req.user.sub },
      { operation: 'remove group member' },
    );
  }

  @Put('conversations/group/:conversationId/members/:userId/role')
  async updateMemberRole(
    @Param('conversationId') conversationId: string,
    @Param('userId') userId: string,
    @Body() dto: Omit<UpdateMemberRoleDto, 'conversationId' | 'userId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<{ success: boolean; message: string }>> {
    this.logger.log(
      `Updating role for member ${userId} in group conversation ${conversationId}`,
    );

    return this.microserviceClient.sendAndWrap<{
      success: boolean;
      message: string;
    }>(
      this.socialService,
      MESSAGING_PATTERNS.GROUP_UPDATE_MEMBER_ROLE,
      { ...dto, conversationId, userId, requesterId: req.user.sub },
      { operation: 'update member role' },
    );
  }

  @Post('conversations/:conversationId/leave')
  async leaveConversation(
    @Param('conversationId') conversationId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<{ success: boolean; message: string }>> {
    this.logger.log(
      `User ${req.user.sub} leaving conversation ${conversationId}`,
    );

    return this.microserviceClient.sendAndWrap<{
      success: boolean;
      message: string;
    }>(
      this.socialService,
      MESSAGING_PATTERNS.CONVERSATION_LEAVE,
      { conversationId, userId: req.user.sub },
      { operation: 'leave conversation' },
    );
  }

  // ============================================================
  // MESSAGES
  // ============================================================

  @Post('conversations/:conversationId/messages')
  async sendMessage(
    @Param('conversationId') conversationId: string,
    @Body() dto: Omit<SendMessageDto, 'conversationId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<MessageDto>> {
    this.logger.log(`Sending message to conversation ${conversationId}`);

    return this.microserviceClient.sendAndWrap<MessageDto>(
      this.socialService,
      MESSAGING_PATTERNS.MESSAGE_SEND,
      { ...dto, conversationId, userId: req.user.sub },
      { operation: 'send message' },
    );
  }

  @Put('messages/:messageId')
  async editMessage(
    @Param('messageId') messageId: string,
    @Body() dto: Omit<EditMessageDto, 'messageId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<MessageDto>> {
    this.logger.log(`Editing message ${messageId}`);

    return this.microserviceClient.sendAndWrap<MessageDto>(
      this.socialService,
      MESSAGING_PATTERNS.MESSAGE_EDIT,
      { ...dto, messageId, userId: req.user.sub },
      { operation: 'edit message' },
    );
  }

  @Delete('messages/:messageId')
  async deleteMessage(
    @Param('messageId') messageId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    this.logger.log(`Deleting message ${messageId}`);

    return this.microserviceClient.sendAndWrap<{ success: boolean }>(
      this.socialService,
      MESSAGING_PATTERNS.MESSAGE_DELETE,
      { messageId, userId: req.user.sub },
      { operation: 'delete message' },
    );
  }

  @Post('messages/:messageId/reactions')
  async reactToMessage(
    @Param('messageId') messageId: string,
    @Body() dto: Omit<ReactToMessageDto, 'messageId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    this.logger.log(`Reacting to message ${messageId}`);

    return this.microserviceClient.sendAndWrap<{ success: boolean }>(
      this.socialService,
      MESSAGING_PATTERNS.MESSAGE_REACT,
      { ...dto, messageId, userId: req.user.sub },
      { operation: 'react to message' },
    );
  }

  @Delete('messages/:messageId/reactions')
  async removeMessageReaction(
    @Param('messageId') messageId: string,
    @Body() dto: Omit<ReactToMessageDto, 'messageId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    this.logger.log(`Removing reaction from message ${messageId}`);

    return this.microserviceClient.sendAndWrap<{ success: boolean }>(
      this.socialService,
      MESSAGING_PATTERNS.MESSAGE_REMOVE_REACTION,
      { ...dto, messageId, userId: req.user.sub },
      { operation: 'remove message reaction' },
    );
  }

  @Post('conversations/:conversationId/read')
  async markMessagesRead(
    @Param('conversationId') conversationId: string,
    @Body() dto: Omit<MarkMessagesReadDto, 'conversationId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    this.logger.log(
      `Marking messages as read in conversation ${conversationId}`,
    );

    return this.microserviceClient.sendAndWrap<{ success: boolean }>(
      this.socialService,
      MESSAGING_PATTERNS.MESSAGES_MARK_READ,
      { ...dto, conversationId, userId: req.user.sub },
      { operation: 'mark messages read' },
    );
  }

  // ============================================================
  // QUERIES
  // ============================================================

  @Get('conversations')
  async getConversations(
    @Query() query: GetConversationsDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<ConversationListDto>> {
    this.logger.log(`Getting conversations for user ${req.user.sub}`);

    return this.microserviceClient.sendAndWrap<ConversationListDto>(
      this.socialService,
      MESSAGING_PATTERNS.CONVERSATION_LIST,
      { ...query, userId: req.user.sub },
      { operation: 'get conversations' },
    );
  }

  @Get('conversations/:conversationId/messages')
  async getMessages(
    @Param('conversationId') conversationId: string,
    @Query() query: Omit<GetMessagesDto, 'conversationId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<MessageListDto>> {
    this.logger.log(`Getting messages for conversation ${conversationId}`);

    return this.microserviceClient.sendAndWrap<MessageListDto>(
      this.socialService,
      MESSAGING_PATTERNS.MESSAGES_GET,
      { ...query, conversationId, userId: req.user.sub },
      { operation: 'get messages' },
    );
  }

  @Get('conversations/:conversationId/messages/search')
  async searchMessages(
    @Param('conversationId') conversationId: string,
    @Query() query: Omit<SearchMessagesDto, 'conversationId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<MessageListDto>> {
    this.logger.log(`Searching messages in conversation ${conversationId}`);

    return this.microserviceClient.sendAndWrap<MessageListDto>(
      this.socialService,
      MESSAGING_PATTERNS.MESSAGES_SEARCH,
      { ...query, conversationId, userId: req.user.sub },
      { operation: 'search messages' },
    );
  }

  // ============================================================
  // SETTINGS
  // ============================================================

  @Put('conversations/:conversationId/settings')
  async updateConversationSettings(
    @Param('conversationId') conversationId: string,
    @Body() dto: Omit<UpdateConversationSettingsDto, 'conversationId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    this.logger.log(`Updating settings for conversation ${conversationId}`);

    return this.microserviceClient.sendAndWrap<{ success: boolean }>(
      this.socialService,
      MESSAGING_PATTERNS.CONVERSATION_SETTINGS_UPDATE,
      { ...dto, conversationId, userId: req.user.sub },
      { operation: 'update conversation settings' },
    );
  }

  @Get('conversations/:conversationId/settings')
  async getConversationSettings(
    @Param('conversationId') conversationId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<unknown>> {
    this.logger.log(`Getting settings for conversation ${conversationId}`);

    return this.microserviceClient.sendAndWrap<unknown>(
      this.socialService,
      MESSAGING_PATTERNS.CONVERSATION_SETTINGS_GET,
      { conversationId, userId: req.user.sub },
      { operation: 'get conversation settings' },
    );
  }

  // ============================================================
  // TYPING INDICATORS
  // ============================================================

  @Post('conversations/:conversationId/typing')
  async setTypingIndicator(
    @Param('conversationId') conversationId: string,
    @Body() dto: Omit<SetTypingIndicatorDto, 'conversationId'>,
    @Req() req: AuthenticatedRequest,
  ): Promise<BaseResponseDto<{ success: boolean }>> {
    this.logger.log(
      `Setting typing indicator for conversation ${conversationId}`,
    );

    return this.microserviceClient.sendAndWrap<{ success: boolean }>(
      this.socialService,
      MESSAGING_PATTERNS.TYPING_SET,
      { ...dto, conversationId, userId: req.user.sub },
      { operation: 'set typing indicator' },
    );
  }
}
