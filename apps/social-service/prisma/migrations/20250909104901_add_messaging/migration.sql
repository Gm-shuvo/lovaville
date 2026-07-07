-- CreateEnum
CREATE TYPE "public"."MessageType" AS ENUM ('TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT', 'SYSTEM');

-- CreateEnum
CREATE TYPE "public"."ConversationType" AS ENUM ('DIRECT', 'GROUP');

-- CreateEnum
CREATE TYPE "public"."GroupMemberRole" AS ENUM ('ADMIN', 'MODERATOR', 'MEMBER');

-- CreateEnum
CREATE TYPE "public"."GroupPrivacy" AS ENUM ('PUBLIC', 'PRIVATE', 'SECRET');

-- CreateEnum
CREATE TYPE "public"."MessageStatus" AS ENUM ('SENT', 'DELIVERED', 'READ', 'FAILED');

-- CreateTable
CREATE TABLE "public"."conversations" (
    "id" TEXT NOT NULL,
    "type" "public"."ConversationType" NOT NULL,
    "name" TEXT,
    "description" TEXT,
    "imageUrl" TEXT,
    "privacy" "public"."GroupPrivacy",
    "maxMembers" INTEGER DEFAULT 100,
    "allowInvites" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "lastMessageAt" TIMESTAMP(3),

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."conversation_participants" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "public"."GroupMemberRole",
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "canSendMessages" BOOLEAN NOT NULL DEFAULT true,
    "notifications" BOOLEAN NOT NULL DEFAULT true,
    "lastReadAt" TIMESTAMP(3),
    "lastReadMessageId" TEXT,
    "joinedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "leftAt" TIMESTAMP(3),
    "invitedBy" TEXT,

    CONSTRAINT "conversation_participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."messages" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "content" TEXT,
    "type" "public"."MessageType" NOT NULL DEFAULT 'TEXT',
    "isEdited" BOOLEAN NOT NULL DEFAULT false,
    "editedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "isSystemMessage" BOOLEAN NOT NULL DEFAULT false,
    "replyToId" TEXT,
    "forwardedFromId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."message_media" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "fileKey" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "duration" INTEGER,
    "thumbnail" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."message_reactions" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reactionType" "public"."ReactionType" NOT NULL DEFAULT 'LIKE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_reactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."message_delivery_status" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "public"."MessageStatus" NOT NULL DEFAULT 'SENT',
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),

    CONSTRAINT "message_delivery_status_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."message_threads" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "title" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "message_threads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."typing_indicators" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "isTyping" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL DEFAULT NOW() + INTERVAL '10 seconds',

    CONSTRAINT "typing_indicators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."conversation_settings" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "muteUntil" TIMESTAMP(3),
    "isMuted" BOOLEAN NOT NULL DEFAULT false,
    "customName" TEXT,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "isBlocked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conversation_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "conversations_type_updatedAt_idx" ON "public"."conversations"("type", "updatedAt");

-- CreateIndex
CREATE INDEX "conversations_type_lastMessageAt_idx" ON "public"."conversations"("type", "lastMessageAt");

-- CreateIndex
CREATE INDEX "conversations_privacy_type_idx" ON "public"."conversations"("privacy", "type");

-- CreateIndex
CREATE INDEX "conversation_participants_userId_isActive_idx" ON "public"."conversation_participants"("userId", "isActive");

-- CreateIndex
CREATE INDEX "conversation_participants_conversationId_role_idx" ON "public"."conversation_participants"("conversationId", "role");

-- CreateIndex
CREATE INDEX "conversation_participants_conversationId_lastReadAt_idx" ON "public"."conversation_participants"("conversationId", "lastReadAt");

-- CreateIndex
CREATE UNIQUE INDEX "conversation_participants_conversationId_userId_key" ON "public"."conversation_participants"("conversationId", "userId");

-- CreateIndex
CREATE INDEX "messages_conversationId_createdAt_idx" ON "public"."messages"("conversationId", "createdAt");

-- CreateIndex
CREATE INDEX "messages_senderId_createdAt_idx" ON "public"."messages"("senderId", "createdAt");

-- CreateIndex
CREATE INDEX "messages_type_createdAt_idx" ON "public"."messages"("type", "createdAt");

-- CreateIndex
CREATE INDEX "messages_replyToId_idx" ON "public"."messages"("replyToId");

-- CreateIndex
CREATE INDEX "messages_deletedAt_createdAt_idx" ON "public"."messages"("deletedAt", "createdAt");

-- CreateIndex
CREATE INDEX "message_media_messageId_order_idx" ON "public"."message_media"("messageId", "order");

-- CreateIndex
CREATE INDEX "message_reactions_messageId_reactionType_idx" ON "public"."message_reactions"("messageId", "reactionType");

-- CreateIndex
CREATE INDEX "message_reactions_userId_createdAt_idx" ON "public"."message_reactions"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "message_reactions_messageId_userId_key" ON "public"."message_reactions"("messageId", "userId");

-- CreateIndex
CREATE INDEX "message_delivery_status_userId_status_idx" ON "public"."message_delivery_status"("userId", "status");

-- CreateIndex
CREATE INDEX "message_delivery_status_messageId_status_idx" ON "public"."message_delivery_status"("messageId", "status");

-- CreateIndex
CREATE INDEX "message_delivery_status_readAt_idx" ON "public"."message_delivery_status"("readAt");

-- CreateIndex
CREATE UNIQUE INDEX "message_delivery_status_messageId_userId_key" ON "public"."message_delivery_status"("messageId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "message_threads_messageId_key" ON "public"."message_threads"("messageId");

-- CreateIndex
CREATE INDEX "message_threads_messageId_idx" ON "public"."message_threads"("messageId");

-- CreateIndex
CREATE INDEX "message_threads_isActive_updatedAt_idx" ON "public"."message_threads"("isActive", "updatedAt");

-- CreateIndex
CREATE INDEX "typing_indicators_conversationId_isTyping_idx" ON "public"."typing_indicators"("conversationId", "isTyping");

-- CreateIndex
CREATE INDEX "typing_indicators_expiresAt_idx" ON "public"."typing_indicators"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "typing_indicators_conversationId_userId_key" ON "public"."typing_indicators"("conversationId", "userId");

-- CreateIndex
CREATE INDEX "conversation_settings_userId_isPinned_idx" ON "public"."conversation_settings"("userId", "isPinned");

-- CreateIndex
CREATE INDEX "conversation_settings_userId_isArchived_idx" ON "public"."conversation_settings"("userId", "isArchived");

-- CreateIndex
CREATE INDEX "conversation_settings_userId_isMuted_idx" ON "public"."conversation_settings"("userId", "isMuted");

-- CreateIndex
CREATE UNIQUE INDEX "conversation_settings_conversationId_userId_key" ON "public"."conversation_settings"("conversationId", "userId");

-- AddForeignKey
ALTER TABLE "public"."conversation_participants" ADD CONSTRAINT "conversation_participants_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "public"."conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."messages" ADD CONSTRAINT "messages_replyToId_fkey" FOREIGN KEY ("replyToId") REFERENCES "public"."messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."messages" ADD CONSTRAINT "messages_forwardedFromId_fkey" FOREIGN KEY ("forwardedFromId") REFERENCES "public"."messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."messages" ADD CONSTRAINT "messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "public"."conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."message_media" ADD CONSTRAINT "message_media_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "public"."messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."message_reactions" ADD CONSTRAINT "message_reactions_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "public"."messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."message_delivery_status" ADD CONSTRAINT "message_delivery_status_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "public"."messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
