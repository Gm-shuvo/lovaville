'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { VideoPlayer } from '@/components/ui/VideoPlayer';
import { cn } from '@/lib/utils';
import type { MessageItemProps } from '@/types/messaging';
import type { MessageMediaDto } from '@app/common/client';
import dayjs from 'dayjs';
import isToday from 'dayjs/plugin/isToday';
import isYesterday from 'dayjs/plugin/isYesterday';
import relativeTime from 'dayjs/plugin/relativeTime';
import {
    DownloadIcon,
    EditIcon,
    FileIcon,
    HeartIcon,
    LaughIcon,
    MoreHorizontalIcon,
    PlayIcon,
    ThumbsUpIcon,
    TrashIcon,
    XIcon
} from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

// Initialize dayjs plugins
dayjs.extend(relativeTime);
dayjs.extend(isToday);
dayjs.extend(isYesterday);

/**
 * Individual message item component
 * Mobile-first design with reaction support
 */
export function MessageItem({
  message,
  isOwn,
  showAvatar = true,
  showTimestamp = true,
  onEdit,
  onDelete,
  onReact,
  className,
}: MessageItemProps) {
  const t = useTranslations('messaging');
  const [showActions, setShowActions] = useState(false);

  // Format timestamp
  const formatTimestamp = useCallback((date: string | Date) => {
    const messageDate = dayjs(date);

    if (messageDate.isToday()) {
      return messageDate.format('HH:mm');
    } else if (messageDate.isYesterday()) {
      return `${t('time.yesterday')} ${messageDate.format('HH:mm')}`;
    } else {
      return messageDate.format('MMM D, HH:mm');
    }
  }, [t]);

  // Get relative time for mobile
  const getRelativeTime = useCallback((date: string | Date) => {
    return dayjs(date).fromNow();
  }, []);

  // Handle reaction click
  const handleReactionClick = useCallback((reactionType: string) => {
    onReact?.(message.id, reactionType);
  }, [message.id, onReact]);

  // Handle edit click
  const handleEditClick = useCallback(() => {
    onEdit?.(message.id, message.content || '');
    setShowActions(false);
  }, [message.id, message.content, onEdit]);

  // Handle delete click
  const handleDeleteClick = useCallback(() => {
    onDelete?.(message.id);
    setShowActions(false);
  }, [message.id, onDelete]);

  // Format file size
  const formatFileSize = useCallback((bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  // Handle media download
  const handleDownload = useCallback((url: string, filename: string) => {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, []);

  return (
    <div
      className={cn(
        'group flex gap-3 px-4 py-1 hover:bg-muted/5 transition-all duration-150 relative',
        isOwn && 'flex-row-reverse',
        className
      )}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Avatar or spacer */}
      {!isOwn && (
        <div className="shrink-0 mt-1">
          {showAvatar ? (
            <Avatar className="h-8 w-8 ring-1 ring-background shadow-sm">
              <AvatarImage src={message.senderAvatar} alt={message.senderName} />
              <AvatarFallback className="text-xs font-semibold bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 text-purple-700 dark:text-purple-300">
                {message.senderName?.charAt(0)?.toUpperCase() || 'U'}
              </AvatarFallback>
            </Avatar>
          ) : (
            // Spacer to maintain alignment with previous messages
            <div className="h-8 w-8" />
          )}
        </div>
      )}

      {/* Message content */}
      <div className={cn('flex-1 min-w-0', isOwn && 'text-right')}>
        {/* Sender name and timestamp */}
        {showAvatar && !isOwn && (
          <div className="flex items-center gap-2 mb-1 ml-1">
            <span className="font-semibold text-xs text-foreground/80 truncate">
              {message.senderName || t('conversation.unknownUser')}
            </span>
            {showTimestamp && (
              <span className="text-xs text-muted-foreground/70 font-medium shrink-0">
                {/* Show relative time on mobile, absolute time on desktop */}
                <span className="sm:hidden">
                  {message.createdAt && getRelativeTime(message.createdAt)}
                </span>
                <span className="hidden sm:inline">
                  {message.createdAt && formatTimestamp(message.createdAt)}
                </span>
              </span>
            )}
          </div>
        )}

        {/* Message bubble */}
        <div className={cn(
          'relative group/bubble overflow-visible',
          isOwn ? 'flex justify-end' : 'flex justify-start'
        )}>
          {/* Determine if message has only media (no text) */}
          {(() => {
            const hasText = message.content && message.content.trim();
            const hasMediaOnly = message.media && message.media.length > 0 && !hasText;

            return (
              <div
                className={cn(
                  'max-w-[85%] sm:max-w-[75%] md:max-w-[65%]',
                  'break-words text-sm leading-relaxed',
                  hasMediaOnly
                    ? '' // No background for media-only messages
                    : cn(
                        'px-3 py-2 rounded-2xl shadow-sm transition-all duration-150',
                        isOwn
                          ? 'bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 text-white rounded-br-sm border border-purple-500/20 hover:shadow-md hover:shadow-purple-500/20'
                          : 'bg-purple-50/50 dark:bg-purple-950/30 text-gray-900 dark:text-gray-100 rounded-bl-sm border border-purple-200/40 dark:border-purple-800/40 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:shadow-sm'
                      ),
                  message.isEdited && 'opacity-90'
                )}
              >
            {/* Message content */}
            {message.content && (
              <div className="whitespace-pre-wrap">
                {message.content}
              </div>
            )}

            {/* Media content */}
            {message.media && message.media.length > 0 && (
              <div className={cn(
                message.content ? 'mt-3' : 'mt-0' // No top margin if no text content
              )}>
                {message.media.map((mediaItem, index) => (
                  <div key={index} className="mb-2 last:mb-0">
                    {/* Image */}
                    {mediaItem.mimeType.startsWith('image/') && (
                      <ImageMessage
                        mediaItem={mediaItem}
                        onDownload={handleDownload}
                        // formatFileSize={formatFileSize}
                        hasText={!!(message.content && message.content.trim())}
                      />
                    )}

                    {/* Video */}
                    {mediaItem.mimeType.startsWith('video/') && (
                      <div className="relative max-w-md">
                        <VideoPlayer
                          src={mediaItem.url}
                          poster={mediaItem.thumbnail}
                          className="rounded-lg"
                        />
                        <div className="text-xs text-muted-foreground mt-1">
                          {mediaItem.filename} • {formatFileSize(mediaItem.fileSize)}
                          {mediaItem.width && mediaItem.height && (
                            <span> • {mediaItem.width}×{mediaItem.height}</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Audio */}
                    {mediaItem.mimeType.startsWith('audio/') && (
                      <div className="flex items-center gap-3 p-3 bg-muted rounded-lg max-w-sm">
                        <div className="flex-shrink-0">
                          <PlayIcon className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{mediaItem.filename}</div>
                          <div className="text-sm text-muted-foreground">
                            {formatFileSize(mediaItem.fileSize)}
                            {mediaItem.duration && (
                              <span> • {Math.floor(mediaItem.duration / 60)}:{(mediaItem.duration % 60).toString().padStart(2, '0')}</span>
                            )}
                          </div>
                          <audio controls className="w-full mt-2" preload="metadata">
                            <source src={mediaItem.url} type={mediaItem.mimeType} />
                            {t('message.audioNotSupported')}
                          </audio>
                        </div>
                      </div>
                    )}

                    {/* Document/Other files */}
                    {!mediaItem.mimeType.startsWith('image/') &&
                     !mediaItem.mimeType.startsWith('video/') &&
                     !mediaItem.mimeType.startsWith('audio/') && (
                      <div className="flex items-center gap-3 p-3 bg-muted rounded-lg max-w-sm group/doc cursor-pointer"
                           onClick={() => handleDownload(mediaItem.url, mediaItem.filename)}>
                        <div className="flex-shrink-0">
                          <FileIcon className="h-8 w-8 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate group-hover/doc:text-primary transition-colors">
                            {mediaItem.filename}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {formatFileSize(mediaItem.fileSize)}
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          <DownloadIcon className="h-4 w-4 text-muted-foreground group-hover/doc:text-primary transition-colors" />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Edited indicator */}
            {message.isEdited && (
              <div className={cn(
                'text-xs mt-1 opacity-70',
                isOwn ? 'text-white/70' : 'text-gray-600 dark:text-gray-400'
              )}>
                {t('message.edited')}
              </div>
            )}

            {/* Message reactions */}
            {message.reactions && message.reactions.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {/* Group reactions by type and count them */}
                {Object.entries(
                  message.reactions.reduce((acc, reaction) => {
                    acc[reaction.reactionType] = (acc[reaction.reactionType] || 0) + 1;
                    return acc;
                  }, {} as Record<string, number>)
                ).map(([reactionType, count]) => (
                  <button
                    key={reactionType}
                    onClick={() => handleReactionClick(reactionType)}
                    className={cn(
                      'flex items-center gap-1 px-2 py-1 rounded-full text-xs',
                      'bg-purple-100/50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-950 transition-colors',
                      'border border-purple-200/50 dark:border-purple-800/50'
                    )}
                  >
                    <span>{getReactionEmoji(reactionType)}</span>
                    <span>{count}</span>
                  </button>
                ))}
              </div>
            )}
              </div>
            );
          })()}

          {/* Message actions */}
          {(() => {
            const hasText = message.content && message.content.trim();
            const hasMediaOnly = message.media && message.media.length > 0 && !hasText;

            return (
              <div className={cn(
                'absolute flex items-center gap-1 z-20',
                'opacity-0 group-hover/bubble:opacity-100 transition-opacity',
                'bg-background border border-border rounded-lg shadow-sm p-1',
                hasMediaOnly ? '-top-8' : '-top-10', // Closer to media-only messages
                isOwn ? 'right-0' : 'left-0',
                showActions ? 'opacity-100' : ''
              )}>
            {/* Quick reactions */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleReactionClick('LIKE')}
              className="h-8 w-8 p-0 hover:bg-purple-50 dark:hover:bg-purple-950/30 touch-manipulation"
            >
              <ThumbsUpIcon className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleReactionClick('LOVE')}
              className="h-8 w-8 p-0 hover:bg-purple-50 dark:hover:bg-purple-950/30 touch-manipulation"
            >
              <HeartIcon className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleReactionClick('HAHA')}
              className="h-8 w-8 p-0 hover:bg-purple-50 dark:hover:bg-purple-950/30 touch-manipulation"
            >
              <LaughIcon className="h-4 w-4" />
            </Button>

            {/* More actions menu */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 touch-manipulation"
                >
                  <MoreHorizontalIcon className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align={isOwn ? 'end' : 'start'} className="w-32">
                {/* Reply functionality hidden for now */}
                {/* <DropdownMenuItem>
                  <ReplyIcon className="h-3 w-3 mr-2" />
                  Reply
                </DropdownMenuItem> */}

                {isOwn && onEdit && (
                  <>
                    {/* <DropdownMenuSeparator /> */}
                    <DropdownMenuItem onClick={handleEditClick}>
                      <EditIcon className="h-3 w-3 mr-2" />
                      {t('actions.edit')}
                    </DropdownMenuItem>
                  </>
                )}

                {isOwn && onDelete && (
                  <DropdownMenuItem
                    onClick={handleDeleteClick}
                    className="text-destructive focus:text-destructive"
                  >
                    <TrashIcon className="h-3 w-3 mr-2" />
                    {t('actions.delete')}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

/**
 * Image message component with fullscreen and right-click download
 */
interface ImageMessageProps {
  mediaItem: MessageMediaDto;
  onDownload: (url: string, filename: string) => void;
  // formatFileSize: (bytes: number) => string;
  hasText: boolean;
}

function ImageMessage({ mediaItem, onDownload, hasText }: ImageMessageProps) {
  const t = useTranslations('messaging');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [contextMenuPosition, setContextMenuPosition] = useState({ x: 0, y: 0 });

  const handleImageClick = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsFullscreen(true);
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenuPosition({ x: e.clientX, y: e.clientY });
    setShowContextMenu(true);
  }, []);

  const handleDownload = useCallback(() => {
    onDownload(mediaItem.url, mediaItem.filename);
    setShowContextMenu(false);
  }, [mediaItem.url, mediaItem.filename, onDownload]);

  const handleCloseFullscreen = useCallback(() => {
    setIsFullscreen(false);
  }, []);

  // Close context menu when clicking elsewhere
  const handleClickOutside = useCallback(() => {
    setShowContextMenu(false);
  }, []);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) {
          setIsFullscreen(false);
        }
        if (showContextMenu) {
          setShowContextMenu(false);
        }
      }
    };

    if (isFullscreen || showContextMenu) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [isFullscreen, showContextMenu]);

  return (
    <>
      <div className={cn(
        "relative group/media",
        hasText ? "max-w-sm" : "max-w-md" // Larger when no text
      )}>
        <div
          className="relative rounded-lg overflow-hidden cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]"
          onClick={handleImageClick}
          onContextMenu={handleContextMenu}
        >
          <Image
            src={mediaItem.url}
            alt={mediaItem.filename}
            width={mediaItem.width || 400}
            height={mediaItem.height || 300}
            className="object-contain max-w-full h-auto rounded-lg"
            style={{ backgroundColor: 'transparent' }}
            onError={(e) => {
              // Fallback for broken images
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>
      </div>

      {/* Context Menu */}
      {showContextMenu && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={handleClickOutside}
          />
          <div
            className="fixed z-50 bg-background border border-border rounded-md shadow-lg py-1 min-w-[120px]"
            style={{
              left: `${contextMenuPosition.x}px`,
              top: `${contextMenuPosition.y}px`,
            }}
          >
            <button
              onClick={handleDownload}
              className="w-full px-3 py-2 text-sm hover:bg-muted text-left flex items-center gap-2"
            >
              <DownloadIcon className="h-4 w-4" />
              {t('actions.download')}
            </button>
          </div>
        </>
      )}

      {/* Fullscreen Modal */}
      {isFullscreen && (
        <div className="fixed inset-0 z-[99999] bg-black/90 flex items-center justify-center">
          <div className="relative max-w-[95vw] max-h-[95vh]">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCloseFullscreen}
              className="absolute -top-12 right-0 text-white hover:bg-white/20 z-10"
            >
              <XIcon className="h-6 w-6" />
            </Button>
            <Image
              src={mediaItem.url}
              alt={mediaItem.filename}
              width={mediaItem.width || 800}
              height={mediaItem.height || 600}
              className="object-contain max-w-full max-h-full"
              style={{ backgroundColor: 'transparent' }}
              onClick={handleCloseFullscreen}
            />
          </div>
          {/* Download button in fullscreen */}
          <Button
            variant="secondary"
            size="sm"
            onClick={handleDownload}
            className="absolute bottom-4 right-4 bg-black/60 hover:bg-black/80 text-white border-white/20"
          >
            <DownloadIcon className="h-4 w-4 mr-2" />
            {t('actions.download')}
          </Button>
        </div>
      )}
    </>
  );
}

/**
 * Get emoji for reaction type
 */
function getReactionEmoji(reactionType: string): string {
  switch (reactionType) {
    case 'LIKE':
      return '👍';
    case 'LOVE':
      return '❤️';
    case 'HAHA':
      return '😂';
    case 'WOW':
      return '😮';
    case 'SAD':
      return '😢';
    case 'ANGRY':
      return '😠';
    default:
      return '👍';
  }
}
