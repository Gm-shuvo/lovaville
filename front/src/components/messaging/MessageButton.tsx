'use client';

import { useChatManager } from '@/components/messaging/ChatManager';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useMessagingPermissions } from '@/hooks/useMessagingPermissions';
import { cn } from '@/lib/utils';
import { MessageCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface MessageButtonProps {
  userId: string;
  userName: string;
  userAvatar?: string;
  variant?: 'default' | 'outline' | 'ghost' | 'link';
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  showText?: boolean;
  openInChat?: boolean; // If true, opens draggable chat. If false, navigates to messages page
  className?: string;
  disabled?: boolean;
}

/**
 * Message button component that respects user messaging preferences
 * Can either open a draggable chat or navigate to messages page
 */
export function MessageButton({
  userId,
  userName,
  userAvatar,
  variant = 'default',
  size = 'md',
  showIcon = true,
  showText = true,
  openInChat = true,
  className,
  disabled = false,
}: MessageButtonProps) {
  const t = useTranslations('messaging');
  const tErrors = useTranslations('messaging.errors');
  const tCommon = useTranslations('common');
  const { openChat } = useChatManager();
  const router = useRouter();

  // Check messaging permissions
  const { canMessage, reason, isLoading } = useMessagingPermissions(userId);

  const handleMessage = useCallback(() => {
    if (!canMessage) {
      if (reason) {
        // Translate the error reason key
        toast.error(tErrors(reason));
      }
      return;
    }

    if (openInChat) {
      // Open draggable chat box
      openChat(userId, userName, userAvatar);
    } else {
      // Navigate to messages page and create conversation
      router.push(`/messages?user=${userId}`);
    }
  }, [canMessage, reason, openInChat, openChat, userId, userName, userAvatar, router, tErrors]);

  // Button size classes
  const sizeClasses = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-9 px-4 text-sm',
    lg: 'h-10 px-6 text-base',
  };

  // Icon size classes
  const iconSizeClasses = {
    sm: 'h-3 w-3',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  const buttonContent = (
    <>
      {showIcon && (
        <MessageCircle className={cn(
          iconSizeClasses[size],
          showText && 'mr-2'
        )} />
      )}
      {showText && t('button.message')}
    </>
  );

  const isDisabled = disabled || isLoading || !canMessage;

  if (reason && !canMessage) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant={variant}
              className={cn(sizeClasses[size], 'opacity-50 cursor-not-allowed', className)}
              disabled
            >
              {buttonContent}
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>{tErrors(reason)}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <Button
      variant={variant}
      className={cn(sizeClasses[size], className)}
      onClick={handleMessage}
      disabled={isDisabled}
    >
      {isLoading ? (
        <>
          <div className={cn(iconSizeClasses[size], 'animate-spin border-2 border-current border-t-transparent rounded-full', showText && 'mr-2')} />
          {showText && tCommon('loading')}
        </>
      ) : (
        buttonContent
      )}
    </Button>
  );
}

/**
 * Compact message button for use in lists or small spaces
 */
export function MessageButtonCompact({
  userId,
  userName,
  userAvatar,
  className,
  disabled = false,
}: Pick<MessageButtonProps, 'userId' | 'userName' | 'userAvatar' | 'className' | 'disabled'>) {
  return (
    <MessageButton
      userId={userId}
      userName={userName}
      userAvatar={userAvatar}
      variant="ghost"
      size="sm"
      showIcon={true}
      showText={false}
      openInChat={true}
      className={cn('h-8 w-8 p-0', className)}
      disabled={disabled}
    />
  );
}

/**
 * Full message button for profile pages
 */
export function MessageButtonFull({
  userId,
  userName,
  userAvatar,
  openInChat = false, // Profile pages usually navigate to messages
  className,
  disabled = false,
}: Pick<MessageButtonProps, 'userId' | 'userName' | 'userAvatar' | 'openInChat' | 'className' | 'disabled'>) {
  return (
    <MessageButton
      userId={userId}
      userName={userName}
      userAvatar={userAvatar}
      variant="outline"
      size="md"
      showIcon={true}
      showText={true}
      openInChat={openInChat}
      className={className}
      disabled={disabled}
    />
  );
}
