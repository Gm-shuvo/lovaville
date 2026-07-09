'use client';

import { Badge } from '@/components/ui/badge';
import { useUser } from '@/hooks/api/useUserApi';
import { useAuth } from '@/hooks/useAuth';
import { UserPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';

interface TaggedUserDisplayProps {
  tags: Array<{
    id: string;
    userId: string;
    status: string;
    respondedAt?: Date;
  }>;
  className?: string;
  maxVisible?: number;
  authorId?: string; // Add authorId to know if current user is the post author
}

interface UserAvatarProps {
  userId: string;
  size?: 'sm' | 'md';
}

function UserAvatar({ userId, size = 'sm' }: UserAvatarProps) {
  const { data: user } = useUser(userId);

  const sizeClasses = size === 'sm' ? 'h-6 w-6 text-xs' : 'h-8 w-8 text-sm';

  if (!user) {
    return (
      <div className={`${sizeClasses} rounded-full bg-purple-100 dark:bg-gray-800 animate-pulse`} />
    );
  }

  return (
    <Link
      href={`/profile/${user.slug ?? user.id}`}
      className="group relative flex-shrink-0"
    >
      {user.profile?.profilePictureUrl ? (
        <Image
          src={user.profile.profilePictureUrl}
          alt={user.nickname ?? user.email?.split('@')[0] ?? 'User'}
          width={size === 'sm' ? 24 : 32}
          height={size === 'sm' ? 24 : 32}
          className={`${sizeClasses} rounded-full object-cover ring-2 ring-white transition-transform group-hover:scale-110`}
        />
      ) : (
        <div
          className={`${sizeClasses} flex items-center justify-center rounded-full bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-gray-800 dark:to-gray-700 font-semibold text-purple-700 dark:text-purple-400 ring-2 ring-white dark:ring-gray-800 transition-transform group-hover:scale-110`}
        >
          {(user.nickname ?? user.email ?? 'U')[0].toUpperCase()}
        </div>
      )}
    </Link>
  );
}

interface UserNameProps {
  userId: string;
  status?: string;
  showStatus?: boolean;
}

function UserName({ userId, status, showStatus = false }: UserNameProps) {
  const t = useTranslations('social.taggedUsers');
  const { data: user } = useUser(userId);

  if (!user) {
    return <span className="h-4 w-20 bg-purple-100 dark:bg-gray-800 animate-pulse rounded" />;
  }

  return (
    <span className="flex items-center gap-1.5">
      <Link
        href={`/profile/${user.slug ?? user.id}`}
        className="font-medium text-gray-900 dark:text-gray-100 hover:text-purple-600 dark:hover:text-purple-400 hover:underline"
      >
        {user.nickname ?? user.email?.split('@')[0] ?? 'User'}
      </Link>
      {showStatus && status && (
        <Badge
          variant={
            status === 'APPROVED'
              ? 'default'
              : status === 'REJECTED'
              ? 'destructive'
              : 'secondary'
          }
          className="text-xs px-1.5 py-0 h-5"
        >
          {status === 'PENDING_APPROVAL' ? t('pending') : status === 'APPROVED' ? t('approved') : t('rejected')}
        </Badge>
      )}
    </span>
  );
}

export function TaggedUserDisplay({
  tags,
  className = '',
  maxVisible = 3,
  authorId,
}: TaggedUserDisplayProps) {
  const t = useTranslations('social.taggedUsers');
  const [showAll, setShowAll] = useState(false);
  const { user } = useAuth();

  if (!tags || tags.length === 0) {
    return null;
  }

  // If current user is the author, show all tags with status
  // Otherwise, only show approved tags
  const isAuthor = user?.id === authorId;
  const displayTags = isAuthor
    ? tags
    : tags.filter((tag) => tag.status === 'APPROVED');

  if (displayTags.length === 0) {
    return null;
  }

  const visibleTags = showAll ? displayTags : displayTags.slice(0, maxVisible);
  const remainingCount = displayTags.length - maxVisible;

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <UserPlus className="h-4 w-4 text-purple-500 dark:text-purple-400 flex-shrink-0" />

      {/* Avatar stack */}
      <div className="flex -space-x-2">
        {visibleTags.map((tag) => (
          <UserAvatar key={tag.userId} userId={tag.userId} size="sm" />
        ))}
      </div>

      {/* Names */}
      <div className="flex flex-wrap items-center gap-1 text-sm">
        <span className="text-gray-600 dark:text-gray-400">{t('with')}</span>
        {visibleTags.map((tag, index) => (
          <span key={tag.userId} className="flex items-center gap-1">
            <UserName
              userId={tag.userId}
              status={tag.status}
              showStatus={isAuthor}
            />
            {index < visibleTags.length - 1 && (
              <span className="text-gray-500 dark:text-gray-400">,</span>
            )}
          </span>
        ))}

        {/* Show more button */}
        {!showAll && remainingCount > 0 && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="text-purple-600 dark:text-purple-400 hover:underline font-medium ml-1"
          >
            {t('showMore', { count: remainingCount, type: remainingCount === 1 ? t('other') : t('others') })}
          </button>
        )}

        {/* Show less button */}
        {showAll && displayTags.length > maxVisible && (
          <button
            type="button"
            onClick={() => setShowAll(false)}
            className="text-purple-600 dark:text-purple-400 hover:underline font-medium ml-1"
          >
            {t('showLess')}
          </button>
        )}
      </div>
    </div>
  );
}
