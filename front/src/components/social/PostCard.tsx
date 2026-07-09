'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import {
  useAddPostReaction,
  useAdminDeletePost,
  useComments,
  useDeletePost,
  useRemovePostReaction
} from '@/hooks/api/useSocialApi';
import { useAuth } from '@/hooks/useAuth';
import { LogCategory, logger } from '@/lib/logger';
import { cn } from '@/lib/utils';
import { createBasicMentionMap } from '@/utils/textProcessing';
import type { PostResponseDto, ReactionTypeDto } from '@app/common/dto/social';
import {
  Heart,
  MessageCircle,
  MoreHorizontal,
  Quote,
  Repeat2,
  Sparkles,
  Trash2,
  User
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { CommentSection } from './CommentSection';
import { MediaDisplay } from './MediaDisplay';
import { ModerationStatus } from './ModerationStatus';
import { ReactionDetails } from './ReactionDetails';
import { ReactionPicker } from './ReactionPicker';
import { RichText } from './RichText';
import { TagApprovalBanner } from './TagApprovalBanner';
import { TaggedUserDisplay } from './TaggedUserDisplay';

interface PostCardProps {
  post: PostResponseDto;
  className?: string;
  showComments?: boolean;
  onPostDeleted?: (postId: string) => void;
}

const REACTION_ICONS = {
  LIKE: '👍',
  LOVE: '❤️',
  HAHA: '😂',
  WOW: '😮',
  SAD: '😢',
  ANGRY: '😠',
} as const;

// Removed unused MODERN_REACTION_COLORS

export function PostCard({
  post,
  className = '',
  showComments = false,
  onPostDeleted
}: PostCardProps) {
  const router = useRouter();
  const { user, isAdmin } = useAuth();
  const t = useTranslations('postCard');
  const [showAllComments, setShowAllComments] = useState(showComments);
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [reactionHoverTimeout, setReactionHoverTimeout] = useState<NodeJS.Timeout | null>(null);
  const [longPressTimeout] = useState<NodeJS.Timeout | null>(null);
  const [showReactionDetails, setShowReactionDetails] = useState(false);

  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (reactionHoverTimeout) {
        clearTimeout(reactionHoverTimeout);
      }
      if (longPressTimeout) {
        clearTimeout(longPressTimeout);
      }
    };
  }, [reactionHoverTimeout, longPressTimeout]);

  // Mutations
  const addReaction = useAddPostReaction();
  const removeReaction = useRemovePostReaction();
  const deletePost = useDeletePost();
  const adminDeletePost = useAdminDeletePost();

  // Queries
  const { data: comments } = useComments(post.id, showAllComments);

  const isAuthor = user?.id === post.authorId;
  const isAdminUser = isAdmin();
  const hasReacted = !!post.myReaction;

  // console.log('🔍 PostCard Debug:', {
  //   postId: post.id,
  //   myReaction: post.myReaction,
  //   hasReacted,
  //   reactionsCount: post.reactionsCount,
  //   user: user?.id
  // });

  const handleReaction = async (reactionType: 'LIKE' | 'LOVE' | 'HAHA' | 'WOW' | 'SAD' | 'ANGRY') => {
    // console.log('🎯 handleReaction called:', {
    //   reactionType,
    //   hasReacted,
    //   currentReaction: post.myReaction,
    //   postId: post.id
    // });

    try {
      if (hasReacted) {
        if (post.myReaction === reactionType) {
          // Remove reaction if same reaction is clicked
          console.log('🗑️ Removing reaction');
          await removeReaction.mutateAsync({ postId: post.id });
        } else {
          // Change reaction type
          console.log('🔄 Changing reaction from', post.myReaction, 'to', reactionType);
          await addReaction.mutateAsync({ postId: post.id, reactionType: reactionType as ReactionTypeDto });
        }
      } else {
        // Add new reaction
        console.log('➕ Adding new reaction:', reactionType);
        await addReaction.mutateAsync({ postId: post.id, reactionType: reactionType as ReactionTypeDto });
      }
    } catch (error) {
      console.error('❌ Reaction error:', error);
    }
    setShowReactionPicker(false);
  };

  const handleQuickReaction = useCallback(() => {
    console.log('⚡ handleQuickReaction called:', {
      hasReacted,
      currentReaction: post.myReaction,
      postId: post.id
    });

    if (hasReacted) {
      console.log('🗑️ Quick removing reaction');
      removeReaction.mutate({ postId: post.id });
    } else {
      console.log('⚡ Quick adding LIKE reaction');
      addReaction.mutate({ postId: post.id, reactionType: 'LIKE' as ReactionTypeDto });
    }
  }, [hasReacted, post.myReaction, post.id, removeReaction, addReaction]);

  // Improved hover handlers for reaction picker
  // const handleReactionMouseEnter = () => {
  //   if (reactionHoverTimeout) {
  //     clearTimeout(reactionHoverTimeout);
  //     setReactionHoverTimeout(null);
  //   }
  //   setShowReactionPicker(true);
  // };

  // const handleReactionMouseLeave = () => {
  //   const timeout = setTimeout(() => {
  //     setShowReactionPicker(false);
  //   }, 300); // 300ms delay before hiding
  //   setReactionHoverTimeout(timeout);
  // };

  const handlePickerMouseEnter = () => {
    if (reactionHoverTimeout) {
      clearTimeout(reactionHoverTimeout);
      setReactionHoverTimeout(null);
    }
  };

  const handlePickerMouseLeave = () => {
    const timeout = setTimeout(() => {
      setShowReactionPicker(false);
    }, 100); // Shorter delay when leaving picker
    setReactionHoverTimeout(timeout);
  };

  // Long press handlers for mobile
  // const handleTouchStart = useCallback(() => {
  //   setIsLongPressing(false);
  //   const timeout = setTimeout(() => {
  //     setIsLongPressing(true);
  //     setShowReactionPicker(true);
  //   }, 500); // 500ms for long press
  //   setLongPressTimeout(timeout);
  // }, []);

  // const handleTouchEnd = useCallback(() => {
  //   if (longPressTimeout) {
  //     clearTimeout(longPressTimeout);
  //     setLongPressTimeout(null);
  //   }

  //   // If it wasn't a long press, handle as normal click
  //   if (!isLongPressing) {
  //     handleQuickReaction();
  //   }
  //   setIsLongPressing(false);
  // }, [longPressTimeout, isLongPressing, handleQuickReaction]);

  // const handleTouchCancel = useCallback(() => {
  //   if (longPressTimeout) {
  //     clearTimeout(longPressTimeout);
  //     setLongPressTimeout(null);
  //   }
  //   setIsLongPressing(false);
  // }, [longPressTimeout]);

  const handleNavigateToDetails = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;
      const interactive = target.closest(
        'a, button, input, textarea, select, [role="button"], [data-no-nav]'
      );
      if (interactive) return;
      router.push(`/post/${post.id}`);
    },
    [router, post.id]
  );

  const handleDelete = async () => {
    if (!window.confirm(t('confirmDelete'))) return;

    try {
      if (isAdminUser && !isAuthor) {
        await adminDeletePost.mutateAsync({ postId: post.id });
      } else {
        await deletePost.mutateAsync({ postId: post.id });
      }
      onPostDeleted?.(post.id);
    } catch (error) {
      logger.error(LogCategory.API, 'Error deleting post', { error });
    }
  };

  const formatDate = (date: string | Date) => {
    const postDate = new Date(date);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - postDate.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return t('time.justNow');
    if (diffInMinutes < 60) return t('time.minutes', { count: diffInMinutes });
    if (diffInMinutes < 1440) return t('time.hours', { count: Math.floor(diffInMinutes / 60) });
    if (diffInMinutes < 10080) return t('time.days', { count: Math.floor(diffInMinutes / 1440) });

    return postDate.toLocaleDateString();
  };

  const getAuthorInitials = () => {
    if (post.author) {
      // Use nickname or fullName for initials
      const name = post.author.nickname || post.author.fullName || post.author.email?.split('@')[0] || 'U';
      const parts = name.split(' ');
      if (parts.length >= 2) {
        return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
      }
      return name.substring(0, 2).toUpperCase();
    }
    return 'U';
  };

  const getAuthorName = () => {
    if (post.author) {
      return post.author.nickname || post.author.fullName || post.author.email?.split('@')[0] || `User ${post.authorId.slice(0, 8)}`;
    }
    return `User ${post.authorId.slice(0, 8)}`;
  };

      // Get top reactions to display
  const getTopReactions = () => {
    const reactions = [];

    // Use reaction breakdown if available
    if (post.reactionBreakdown) {
      // Sort reaction types by count (descending) and take top 3
      const sortedReactions = Object.entries(post.reactionBreakdown)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([type]) => REACTION_ICONS[type as ReactionTypeDto]);

      reactions.push(...sortedReactions);
    } else {
      // Fallback to showing user's reaction if they reacted
      if (hasReacted && post.myReaction) {
        reactions.push(REACTION_ICONS[post.myReaction]);
      } else if (post.reactionsCount > 0) {
        // Show generic like if there are reactions but no breakdown
        reactions.push('👍');
      }
    }

    return reactions;
  };

  return (
    <div className={cn(
      'bg-gradient-to-br from-white via-white to-purple-50/30 dark:from-gray-900 dark:via-gray-900 dark:to-gray-900',
      'rounded-3xl border border-purple-200/40 dark:border-gray-700 shadow-sm backdrop-blur-sm',
      'transition-all duration-500 hover:shadow-xl hover:border-purple-300/50 dark:hover:border-gray-600',
      'relative overflow-hidden group mx-2 sm:mx-0',
      'before:absolute before:inset-0 before:bg-gradient-to-br before:from-purple-500/5 before:to-indigo-500/5',
      'before:opacity-0 before:transition-opacity before:duration-300 group-hover:before:opacity-100 dark:before:opacity-0',
      className
    )}>
      {/* Modern Header */}
      <div className="relative p-4 sm:p-6 pb-3 sm:pb-4 z-10">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
            <div className="relative flex-shrink-0">
              <Avatar className="h-10 w-10 sm:h-12 sm:w-12 ring-2 ring-background/80 shadow-lg">
                <AvatarImage src={post.author?.profile?.profilePictureUrl} alt="User" />
                <AvatarFallback className="text-sm sm:text-base font-bold bg-gradient-to-br from-primary/20 to-secondary/20 text-primary">
                  {getAuthorInitials()}
                </AvatarFallback>
              </Avatar>
            </div>
            <div className="flex flex-col space-y-1 min-w-0 flex-1">
              <div className="flex items-center space-x-2 min-w-0">
                <Link
                  href={`/profile/${post.author?.slug}`}
                  className="font-bold text-sm sm:text-base text-gray-900 dark:text-white hover:text-purple-600 dark:hover:text-purple-400 transition-all duration-200 hover:scale-105 truncate"
                >
                  {getAuthorName()}
                </Link>
                {/* Show moderation status if not approved */}
                <ModerationStatus
                  status={post.moderationStatus || 'COMPLETED'}
                  decision={post.moderationDecision || 'APPROVED'}
                  explanation={post.moderationExplanation}
                  showText={true}
                />
                {post.isEdited && (
                  <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 text-xs rounded-full font-medium flex-shrink-0">{t('edited')}</span>
                )}
              </div>
              <div className="flex items-center space-x-2 sm:space-x-3 text-xs sm:text-sm min-w-0">
                <span className="flex items-center space-x-1 sm:space-x-1.5 text-gray-600 dark:text-gray-400">
                  <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-purple-600/60 dark:text-purple-400/60 flex-shrink-0" />
                  <Link href={`/post/${post.id}`} className="hover:underline">
                    <span>{formatDate(post.createdAt)}</span>
                  </Link>
                </span>
                <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 bg-gray-400 dark:bg-gray-600 rounded-full flex-shrink-0" />
                <span className="px-2 py-0.5 sm:px-3 sm:py-1 bg-gradient-to-r from-purple-100/60 to-indigo-100/40 dark:from-gray-800 dark:to-gray-700 rounded-full text-xs font-medium capitalize border border-purple-200/30 dark:border-gray-600 flex-shrink-0">
                  {t(`visibility.${post.visibility.toLowerCase()}`)}
                </span>
              </div>

              {/* Tagged Users */}
              {post.tags && post.tags.length > 0 && (
                <div className="mt-2">
                  <TaggedUserDisplay tags={post.tags} maxVisible={3} authorId={post.authorId} />
                </div>
              )}
            </div>
          </div>

          {/* Modern Actions Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 sm:h-10 sm:w-10 rounded-full hover:bg-muted/60 transition-all duration-200 hover:scale-105 flex-shrink-0"
              >
                <MoreHorizontal className="h-4 w-4 sm:h-5 sm:w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 border-border/50 bg-background/95 backdrop-blur-sm">
              {(isAuthor || isAdminUser) && (
                <DropdownMenuItem
                  onClick={handleDelete}
                  className="text-destructive focus:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  {t('actions.deletePost')}
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Tag Approval Banner - Show if current user is tagged with PENDING_APPROVAL */}
      {(() => {
        const myPendingTag = post.tags?.find(
          (tag) => tag.userId === user?.id && tag.status === 'PENDING_APPROVAL'
        );
        if (myPendingTag) {
          return (
            <div className="relative px-4 sm:px-6 pb-4 z-20">
              <TagApprovalBanner
                postId={post.id}
                tagId={myPendingTag.id}
              />
            </div>
          );
        }
        return null;
      })()}

      {/* Modern Content (click to open details) */}
      <div className="relative px-4 sm:px-6 pb-3 sm:pb-4 z-10 cursor-pointer" onClick={handleNavigateToDetails}>
        {/* Original Post Reference (for shares/quotes) */}
        {post.originalPostId && post.originalPost && (
          <div className="mb-4 p-4 border border-border/50 rounded-xl bg-muted/30 transition-colors hover:bg-muted/40">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-3">
              {post.shareType === 'RESHARE' ? (
                <>
                  <Repeat2 className="h-4 w-4" />
                  <span>{t('share.reshared')}</span>
                </>
              ) : (
                <>
                  <Quote className="h-4 w-4" />
                  <span>{t('share.quoted')}</span>
                </>
              )}
            </div>

            {/* Original Post Content */}
            {post.originalPost.content && (
              <div className="mb-3">
                <RichText
                  text={post.originalPost.content}
                  className="text-sm text-foreground leading-relaxed"
                  maxLength={150}
                  showSeeMore={true}
                  mentionMap={createBasicMentionMap(post.originalPost.content)}
                />
              </div>
            )}

            {/* Original Post Media */}
            {post.originalPost.media && post.originalPost.media.length > 0 && (
              <div className="mb-3">
                <MediaDisplay media={post.originalPost.media} />
              </div>
            )}

            {/* Original Post Author Info */}
            <div className="flex items-center space-x-2 text-xs text-muted-foreground pt-2 border-t border-border/30">
              <User className="h-3 w-3" />
              <span>{t('share.originalBy')} {post.originalPost.author.nickname || post.originalPost.author.fullName || post.originalPost.author.email?.split('@')[0] || t('share.unknown')}</span>
              <span>•</span>
              <span>{new Date(post.originalPost.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        )}

        {/* Handle case where original post is deleted or unavailable */}
        {post.originalPostId && !post.originalPost && (
          <div className="mb-4 p-4 border border-border/50 rounded-xl bg-muted/30">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-2">
              {post.shareType === 'RESHARE' ? (
                <>
                  <Repeat2 className="h-4 w-4" />
                  <span>{t('share.reshared')}</span>
                </>
              ) : (
                <>
                  <Quote className="h-4 w-4" />
                  <span>{t('share.quoted')}</span>
                </>
              )}
            </div>
            <div className="text-sm text-muted-foreground italic flex items-center space-x-2">
              <div className="p-2 bg-warning/10 rounded-full">
                <User className="h-3 w-3 text-warning" />
              </div>
              <span>{t('share.unavailable')}</span>
            </div>
          </div>
        )}

        {/* Post Content */}
        {post.content && (
          <div className="mb-3 sm:mb-4">
            <div className="text-foreground leading-relaxed text-sm sm:text-base">
              <RichText
                text={post.content}
                mentionMap={createBasicMentionMap(post.content)}
              />
            </div>
          </div>
        )}

        {/* Post Media */}
        {post.media && post.media.length > 0 && (
          <div className="mb-3 sm:mb-4">
            <MediaDisplay media={post.media} />
          </div>
        )}
      </div>

      {/* Modern Footer with Engagement */}
      <div className="relative px-3 sm:px-6 pt-2 pb-3 sm:pb-4 z-10">
        <div className="w-full space-y-2">
          {/* Compact Engagement Stats */}
          {(post.reactionsCount > 0 || post.commentsCount > 0 || post.resharesCount > 0) && (
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 px-1">
              {post.reactionsCount > 0 && (
                <button
                  onClick={() => setShowReactionDetails(true)}
                  className="flex items-center gap-1 hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
                >
                  <div className="flex -space-x-0.5">
                    {getTopReactions().slice(0, 3).map((reaction, index) => (
                      <span key={index} className="text-sm">
                        {reaction}
                      </span>
                    ))}
                  </div>
                  <span className="font-medium">{post.reactionsCount}</span>
                </button>
              )}
              <div className="flex items-center gap-3">
                {post.commentsCount > 0 && (
                  <span className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors cursor-pointer">
                    {post.commentsCount} {t('engagement.comments')}
                  </span>
                )}
                {(post.resharesCount + post.quotesCount) > 0 && (
                  <span>
                    {post.resharesCount + post.quotesCount} {t('engagement.shares')}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Divider */}
          <div className="border-t border-gray-100 dark:border-gray-800" />

          {/* Compact Action Buttons */}
          <div className="flex items-center gap-1 relative py-1">
            {/* Reaction Button */}
            <div className="relative flex-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleQuickReaction}
                className={cn(
                  'w-full flex items-center justify-center gap-1.5 py-2 rounded-lg',
                  'transition-all duration-200 font-medium text-sm',
                  'hover:bg-purple-50 dark:hover:bg-gray-800',
                  hasReacted
                    ? 'text-purple-600 dark:text-purple-400'
                    : 'text-gray-600 dark:text-gray-400'
                )}
                disabled={addReaction.isPending || removeReaction.isPending}
              >
                {hasReacted && post.myReaction ? (
                  <>
                    <span className="text-base">
                      {REACTION_ICONS[post.myReaction]}
                    </span>
                    <span className="text-xs font-medium">
                      {post.myReaction === 'LIKE' ? t('reactions.liked') : t(`reactions.${post.myReaction.toLowerCase()}`)}
                    </span>
                  </>
                ) : (
                  <>
                    <Heart className="h-4 w-4" />
                    <span className="text-xs">{t('reactions.like')}</span>
                  </>
                )}
              </Button>

              {showReactionPicker && (
                <div
                  className="absolute -top-14 left-0 z-50"
                  onMouseEnter={handlePickerMouseEnter}
                  onMouseLeave={handlePickerMouseLeave}
                >
                  <ReactionPicker onReaction={handleReaction} />
                </div>
              )}
            </div>

            {/* Comment Button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowAllComments(!showAllComments)}
              className={cn(
                'flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg',
                'transition-all duration-200 font-medium text-sm',
                'hover:bg-purple-50 dark:hover:bg-gray-800',
                showAllComments
                  ? 'text-purple-600 dark:text-purple-400'
                  : 'text-gray-600 dark:text-gray-400'
              )}
            >
              <MessageCircle className="h-4 w-4" />
              <span className="text-xs">{t('buttons.comment')}</span>
            </Button>


          </div>

          {/* Comments Section */}
          {showAllComments && (
            <CommentSection
              postId={post.id}
              comments={comments?.comments || []}
              className="mt-4"
            />
          )}
        </div>
      </div>

      {/* Reaction Picker is rendered within the like button container */}

      {/* Reaction Details Modal */}
      <ReactionDetails
        post={post}
        isOpen={showReactionDetails}
        onClose={() => setShowReactionDetails(false)}
      />
    </div>
  );
}
