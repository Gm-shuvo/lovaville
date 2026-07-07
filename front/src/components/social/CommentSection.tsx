'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { useTranslations } from 'next-intl';
import {
  useAddCommentReaction,
  useCreateComment,
  useDeleteComment,
  useRemoveCommentReaction,
  useReplies
} from '@/hooks/api/useSocialApi';
import { useUser } from '@/hooks/api/useUserApi';
import { useAuth } from '@/hooks/useAuth';
import { useMentionInput } from '@/hooks/useMentionInput';
import { LogCategory, logger } from '@/lib/logger';
import { cn } from '@/lib/utils';
import { createBasicMentionMap } from '@/utils/textProcessing';
import type { CommentResponseDto, ReactionTypeDto } from '@app/common/dto/social';
import { ArrowRight, Heart, MessageCircle, MoreHorizontal, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { MentionAutocomplete } from './MentionAutocomplete';
import { RichText } from './RichText';

interface CommentSectionProps {
  postId: string;
  comments: CommentResponseDto[];
  className?: string;
}

interface CommentItemProps {
  comment: CommentResponseDto;
  postId: string;
  onReply?: (parentId: string) => void;
}

function CommentItem({ comment, postId, onReply }: CommentItemProps) {
  const { user } = useAuth();
  const t = useTranslations('commentSection');
  const [showReplies, setShowReplies] = useState(false);

  // Fetch comment author information
  const { data: author } = useUser(comment.authorId);

  // Fetch replies for this comment (only when showReplies is true and comment has replies)
  const { data: repliesData } = useReplies(
    postId,
    comment.id,
    showReplies && comment.repliesCount > 0
  );

  const deleteComment = useDeleteComment();
  const addReaction = useAddCommentReaction();
  const removeReaction = useRemoveCommentReaction();

  const isAuthor = user?.id === comment.authorId;
  const hasReacted = !!comment.myReaction;

  const getAuthorInitials = () => {
    if (author) {
      const name = author.nickname || author.fullName || author.email?.split('@')[0] || 'U';
      const parts = name.split(' ');
      if (parts.length >= 2) {
        return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
      }
      return name.substring(0, 2).toUpperCase();
    }
    return 'U';
  };

  const getAuthorName = () => {
    if (author) {
      return author.nickname || author.fullName || author.email?.split('@')[0] || `User ${comment.authorId.slice(0, 8)}`;
    }
    return `User ${comment.authorId.slice(0, 8)}`;
  };

  const handleReaction = () => {
    if (hasReacted) {
      removeReaction.mutate({
        commentId: comment.id,
        postId
      });
    } else {
      addReaction.mutate({
        commentId: comment.id,
        reactionType: 'LIKE' as ReactionTypeDto,
        postId
      });
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(t('confirmDelete'))) return;

    try {
      await deleteComment.mutateAsync({
        commentId: comment.id,
        postId
      });
    } catch (error) {
      // Error handled by mutation
      logger.error(LogCategory.API, 'Error deleting comment', { error });
    }
  };

  const formatDate = (date: string | Date) => {
    const commentDate = new Date(date);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - commentDate.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return t('time.justNow');
    if (diffInMinutes < 60) return t('time.minutes', { count: diffInMinutes });
    if (diffInMinutes < 1440) return t('time.hours', { count: Math.floor(diffInMinutes / 60) });
    if (diffInMinutes < 10080) return t('time.days', { count: Math.floor(diffInMinutes / 1440) });

    return commentDate.toLocaleDateString();
  };



  return (
    <div className={cn('space-y-2', comment.depth > 0 && 'ml-4 border-l border-purple-200/30 dark:border-gray-700 pl-3')}>
      <div className="flex space-x-2.5">
        <Avatar className="h-8 w-8 flex-shrink-0">
          <AvatarImage src={undefined} alt="User" />
          <AvatarFallback className="text-xs font-semibold bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-gray-800 dark:to-gray-700 text-purple-700 dark:text-purple-400">
            {getAuthorInitials()}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0 space-y-1.5">
          {/* Compact Comment Bubble */}
          <div className="bg-purple-50/50 dark:bg-gray-800 rounded-lg px-3 py-2 border border-purple-200/30 dark:border-gray-700">
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-semibold text-xs text-gray-900 dark:text-white truncate">
                  {getAuthorName()}
                </span>
                <span className="text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                  {formatDate(comment.createdAt)}
                </span>
              </div>
              {isAuthor && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-purple-100 dark:hover:bg-gray-700 flex-shrink-0 ml-1">
                      <MoreHorizontal className="h-3 w-3" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-36">
                    <DropdownMenuItem
                      onClick={handleDelete}
                      className="text-destructive focus:text-destructive hover:bg-destructive/10 text-xs"
                    >
                      <Trash2 className="h-3 w-3 mr-2" />
                      {t('actions.delete')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
            <div className="text-sm text-gray-900 dark:text-gray-100 leading-snug">
              <RichText
                text={comment.content || ''}
                mentionMap={createBasicMentionMap(comment.content || '')}
              />
            </div>
          </div>

          {/* Compact Comment Actions */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <button
                onClick={handleReaction}
                className={cn(
                  'text-xs font-medium transition-colors flex items-center gap-1',
                  hasReacted
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400'
                )}
                disabled={addReaction.isPending || removeReaction.isPending}
              >
                <Heart className={cn('h-3 w-3', hasReacted && 'fill-current')} />
                {comment.reactionsCount > 0 && <span>{comment.reactionsCount}</span>}
              </button>

              {comment.depth === 0 && (
                <button
                  onClick={() => onReply?.(comment.id)}
                  className="text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 transition-colors flex items-center gap-1"
                >
                  <MessageCircle className="h-3 w-3" />
                  <span>{t('actions.reply')}</span>
                </button>
              )}
            </div>

            {comment.repliesCount > 0 && comment.depth === 0 && (
              <button
                onClick={() => setShowReplies(!showReplies)}
                className="text-xs font-medium text-purple-600 dark:text-purple-400 hover:underline flex items-center gap-1"
              >
                <span>{comment.repliesCount} {comment.repliesCount === 1 ? t('replies.single') : t('replies.multiple')}</span>
                <ArrowRight className={cn('h-3 w-3 transition-transform duration-200', showReplies && 'rotate-90')} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Compact Nested Replies */}
      {showReplies && comment.repliesCount > 0 && (
        <div className="mt-2 ml-8 space-y-2">
          {repliesData?.comments ? (
            repliesData.comments.map((reply: CommentResponseDto) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                postId={postId}
                // Replies can't have replies (depth = 1 is max)
                onReply={undefined}
              />
            ))
          ) : (
            <div className="flex items-center gap-2 px-3 py-2 text-gray-500 dark:text-gray-400">
              <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-purple-600 dark:border-purple-400"></div>
              <p className="text-xs">{t('actions.loadingReplies')}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CommentSection({ postId, comments, className = '' }: CommentSectionProps) {
  const { user } = useAuth();
  const t = useTranslations('commentSection');
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);

  const createComment = useCreateComment();

  // Mention autocomplete functionality for comment input
  const {
    textareaRef,
    mentionAutocompleteRef,
    showMentionDropdown,
    searchResults,
    isSearching,
    selectedMentionIndex,
    dropdownPosition,
    handleInputChange: handleMentionInputChange,
    handleKeyDown: handleMentionKeyDown,
    handleCursorPositionChange,
    handleMentionSelect,
    setSelectedMentionIndex,
    getMentionedUserIds,
  } = useMentionInput({
    value: newComment,
    onChange: setNewComment,
  });

  const handleSubmitComment = async () => {
    if (!newComment.trim()) return;

    try {
      const content = newComment.trim();
      const mentionedUserIds = getMentionedUserIds();

      await createComment.mutateAsync({
        postId,
        content,
        parentCommentId: replyingTo || undefined,
        mentionedUserIds: mentionedUserIds.length > 0 ? mentionedUserIds : undefined,
      });
      setNewComment('');
      setReplyingTo(null);
    } catch (error) {
      // Error handled by mutation
      logger.error(LogCategory.API, 'Error creating comment', { error });
    }
  };

  const getAuthorInitials = () => {
    // This would typically come from user data, for now use a placeholder
    return user?.email?.charAt(0).toUpperCase() || 'U';
  };

  return (
    <div className={cn('space-y-3', className)}>
      {/* Compact Comment Input */}
      <div className="bg-purple-50/30 dark:bg-gray-800 rounded-lg p-3 border border-purple-200/30 dark:border-gray-700">
        <div className="flex gap-2.5">
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarImage src={undefined} alt="You" />
            <AvatarFallback className="text-xs font-semibold bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-gray-800 dark:to-gray-700 text-purple-700 dark:text-purple-400">
              {getAuthorInitials()}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0 space-y-2">
            {replyingTo && (
              <div className="flex items-center justify-between px-2 py-1 bg-purple-100/50 dark:bg-gray-700 rounded text-xs">
                <div className="flex items-center gap-1.5 text-purple-700 dark:text-purple-400">
                  <ArrowRight className="h-3 w-3" />
                  <span className="font-medium">{t('replies.replyingTo')}</span>
                </div>
                <button
                  onClick={() => setReplyingTo(null)}
                  className="text-purple-700 dark:text-purple-400 hover:text-purple-800 dark:hover:text-purple-300"
                >
                  ×
                </button>
              </div>
            )}

            <div className="relative">
              <Textarea
                ref={textareaRef}
                placeholder={replyingTo ? t('input.placeholderReply') : t('input.placeholder')}
                value={newComment}
                onChange={(e) => {
                  setNewComment(e.target.value);
                  handleMentionInputChange(e);
                }}
                onKeyDown={(e) => {
                  // Handle Enter key for both mention selection and comment submission
                  if (showMentionDropdown && e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    mentionAutocompleteRef.current?.selectCurrentItem();
                  } else if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmitComment();
                  } else {
                    handleMentionKeyDown(e);
                  }
                }}
                onSelect={handleCursorPositionChange}
                maxLength={5000}
                rows={2}
                className="resize-none pr-10 rounded-lg border border-purple-200/40 dark:border-gray-700 bg-white dark:bg-gray-900 focus:border-purple-500 dark:focus:border-purple-500 focus:ring-1 focus:ring-purple-200 dark:focus:ring-gray-600 transition-colors placeholder:text-gray-400 dark:placeholder:text-gray-500 text-sm text-gray-900 dark:text-gray-100"
              />

              {/* Mention Autocomplete Dropdown */}
              {showMentionDropdown && (
                <div
                  className="absolute z-50"
                  style={{
                    top: dropdownPosition.top,
                    left: dropdownPosition.left,
                  }}
                >
                  <MentionAutocomplete
                    ref={mentionAutocompleteRef}
                    users={searchResults}
                    isLoading={isSearching}
                    selectedIndex={selectedMentionIndex}
                    onSelectedIndexChange={setSelectedMentionIndex}
                    onSelect={handleMentionSelect}
                  />
                </div>
              )}

              <Button
                size="sm"
                onClick={handleSubmitComment}
                disabled={!newComment.trim() || createComment.isPending}
                className={cn(
                  'absolute bottom-2 right-2 h-7 w-7 p-0 rounded-full transition-all',
                  newComment.trim()
                    ? 'bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-700 hover:via-violet-700 hover:to-indigo-700 text-white'
                    : 'bg-gray-200 dark:bg-gray-700 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                )}
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>

            {newComment.length > 0 && (
              <div className="flex justify-between items-center px-1">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {newComment.length}/5000
                </span>
                <span className="text-xs text-gray-400 dark:text-gray-500">{t('input.hint')}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Comments List */}
      {comments.length > 0 ? (
        <div className="space-y-3">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              postId={postId}
              onReply={setReplyingTo}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-4 text-gray-500 dark:text-gray-400">
          <MessageCircle className="h-6 w-6 mx-auto mb-1.5 opacity-40 text-purple-600 dark:text-purple-400" />
          <p className="text-xs">{t('empty')}</p>
        </div>
      )}
    </div>
  );
}
