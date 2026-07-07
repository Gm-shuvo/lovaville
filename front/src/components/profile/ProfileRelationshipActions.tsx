'use client';

import { Button } from '@/components/ui/button';
import { useRelationshipStatus, useSocialApi } from '@/hooks/api/useSocialApi';
import {
  Check,
  Heart,
  // MessageCircle,
  // MoreHorizontal,
  UserCheck,
  UserPlus,
  Users
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SendFriendRequestDialog } from '../social/SendFriendRequestDialog';

interface ProfileRelationshipActionsProps {
  userId: string;
  userName: string;
  className?: string;
}

export function ProfileRelationshipActions({
  userId,
  userName,
  className = ''
}: ProfileRelationshipActionsProps) {
  const t = useTranslations('profile.relationships');
  const [showFriendRequestDialog, setShowFriendRequestDialog] = useState(false);

  const { data: relationship, isLoading: relationshipLoading } = useRelationshipStatus(userId);
  const {
    sendFriendRequest,
    followUser,
    unfollowUser,
    isLoading: actionLoading
  } = useSocialApi();

  const handleSendFriendRequest = (message: string) => {
    // Convert empty string to undefined for backend
    const finalMessage = message.trim() === '' ? undefined : message;
    sendFriendRequest.mutate(
      { userId, message: finalMessage },
      {
        onSuccess: () => {
          setShowFriendRequestDialog(false);
        },
      }
    );
  };

  const handleFollow = () => {
    followUser.mutate({ userId });
  };

  const handleUnfollow = () => {
    unfollowUser.mutate({ userId });
  };

  if (relationshipLoading) {
    return (
      <div className={`space-y-4 ${className}`}>
        {/* Action Buttons Skeleton */}
        <div className='flex flex-col sm:flex-row gap-3'>
          <div className='h-11 w-32 bg-muted animate-pulse rounded-xl'></div>
          <div className='h-11 w-24 bg-muted animate-pulse rounded-xl'></div>
          <div className='h-11 w-11 bg-muted animate-pulse rounded-xl'></div>
        </div>
        {/* Status Text Skeleton */}
        <div className='h-4 w-48 bg-muted animate-pulse rounded'></div>
      </div>
    );
  }

  if (!relationship) return null;

  const isLoading = actionLoading || sendFriendRequest.isPending;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Main Action Buttons */}
      <div className='flex flex-col sm:flex-row gap-3'>
        {/* Friend Actions */}
        {!relationship.isFriend && relationship.canSendFriendRequest && (
          <Button
            onClick={() => setShowFriendRequestDialog(true)}
            disabled={isLoading}
            className='h-11 px-6 bg-white dark:bg-gray-800 border-2 border-purple-600 dark:border-purple-500 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/20 font-semibold rounded-xl shadow-lg shadow-purple-500/20 hover:shadow-xl hover:shadow-purple-500/30 transition-all duration-300 hover:scale-105'
          >
            <UserPlus className='h-4 w-4 mr-2' />
            {t('addLovarino')}
          </Button>
        )}

        {relationship.hasPendingFriendRequest && (
          <Button
            variant='outline'
            disabled
            className='h-11 px-6 bg-purple-50 dark:bg-purple-900/20 backdrop-blur-sm border-2 border-purple-400/50 dark:border-purple-600/50 text-purple-700 dark:text-purple-300 font-semibold rounded-xl shadow-lg'
          >
            <Check className='h-4 w-4 mr-2' />
            {t('requestSent')}
          </Button>
        )}

        {relationship.isFriend && (
          <Button
            variant='outline'
            disabled
            className='h-11 px-6 bg-white dark:bg-gray-800 border-2 border-purple-600 dark:border-purple-500 text-purple-700 dark:text-purple-300 font-semibold rounded-xl shadow-lg shadow-purple-500/20'
          >
            <Heart className='h-4 w-4 mr-2 fill-purple-600 dark:fill-purple-500' />
            {t('lovarinos')}
          </Button>
        )}

        {/* Follow Actions */}
        {!relationship.isFollowing ? (
          <Button
            variant='outline'
            onClick={handleFollow}
            disabled={isLoading}
            className='h-11 px-6 bg-white dark:bg-gray-800 backdrop-blur-sm border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 hover:border-gray-400 dark:hover:border-gray-500 font-semibold rounded-xl shadow-md hover:shadow-lg transition-all duration-300 hover:scale-105'
          >
            <UserPlus className='h-4 w-4 mr-2' />
            {t('follow')}
          </Button>
        ) : (
          <Button
            variant='outline'
            onClick={handleUnfollow}
            disabled={isLoading}
            className='h-11 px-6 bg-white dark:bg-gray-800 backdrop-blur-sm border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 hover:border-gray-400 dark:hover:border-gray-500 font-semibold rounded-xl shadow-md hover:shadow-lg transition-all duration-300 hover:scale-105'
          >
            <UserCheck className='h-4 w-4 mr-2' />
            {t('following')}
          </Button>
        )}

        {/* Quick Actions */}
        {/* <div className='flex gap-2'>
          <Button
            variant='outline'
            size='icon'
            disabled
            className='h-11 w-11 bg-background/80 backdrop-blur-sm border-border/60 hover:bg-muted/50 rounded-xl transition-all duration-200'
            title='Message (Coming Soon)'
          >
            <MessageCircle className='h-4 w-4' />
          </Button>
        </div> */}
      </div>

      {/* Relationship Status */}
      <div className='bg-gradient-to-br from-purple-50/80 to-indigo-50/80 dark:from-purple-900/20 dark:to-indigo-900/20 rounded-xl p-4 space-y-2 border border-purple-200/40 dark:border-purple-800/40 shadow-md'>
        <div className='flex items-center space-x-2 text-sm'>
          {relationship.isFollowedBy && relationship.isFollowing && (
            <div className='flex items-center space-x-2 text-purple-700 dark:text-purple-300 font-semibold'>
              <Users className='h-4 w-4' />
              <span>{t('youFollowEachOther')}</span>
            </div>
          )}
          {relationship.isFollowedBy && !relationship.isFollowing && (
            <div className='flex items-center space-x-2 text-purple-600 dark:text-purple-400 font-semibold'>
              <UserCheck className='h-4 w-4' />
              <span>{t('followsYou')}</span>
            </div>
          )}
          {!relationship.isFollowedBy && relationship.isFollowing && (
            <div className='flex items-center space-x-2 text-gray-700 dark:text-gray-300 font-medium'>
              <UserCheck className='h-4 w-4' />
              <span>{t('youFollow', { name: userName })}</span>
            </div>
          )}
          {!relationship.isFollowedBy && !relationship.isFollowing && (
            <div className='flex items-center space-x-2 text-gray-600 dark:text-gray-400 font-medium'>
              <Users className='h-4 w-4' />
              <span>{t('noMutualFollowing')}</span>
            </div>
          )}
        </div>

        {relationship.isFriend && relationship.friendshipDate && (
          <div className='flex items-center space-x-2 text-xs text-purple-600 dark:text-purple-400 pt-2 border-t border-purple-200/50 dark:border-purple-800/50 font-medium'>
            <Heart className='h-3 w-3 fill-purple-600 dark:fill-purple-400' />
            <span>{t('lovarinosSince', { date: new Date(relationship.friendshipDate).toLocaleDateString() })}</span>
          </div>
        )}

        {relationship.followDate && relationship.isFollowing && (
          <div className='flex items-center space-x-2 text-xs text-gray-600 dark:text-gray-400 font-medium'>
            <UserCheck className='h-3 w-3' />
            <span>{t('followingSince', { date: new Date(relationship.followDate).toLocaleDateString() })}</span>
          </div>
        )}
      </div>

      <SendFriendRequestDialog
        open={showFriendRequestDialog}
        onOpenChange={setShowFriendRequestDialog}
        userName={userName}
        onSend={handleSendFriendRequest}
        isLoading={sendFriendRequest.isPending}
      />
    </div>
  );
}
