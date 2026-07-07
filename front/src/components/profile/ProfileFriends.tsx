'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useFriends } from '@/hooks/api/useSocialApi';
import { Loader2, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

interface ProfileFriendsProps {
  userId: string;
  isOwnProfile: boolean;
}

export const ProfileFriends = ({ userId, isOwnProfile }: ProfileFriendsProps) => {
  const t = useTranslations('profile.friends');
  const { data: friends, isLoading, error } = useFriends(userId);

  if (isLoading) {
    return (
      <Card className='bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl'>
        <CardHeader>
          <CardTitle className='text-xl font-bold'>
            <span className='!text-purple-700 dark:!text-purple-300'>{t('title')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className='p-8 text-center'>
          <Loader2 className='h-8 w-8 animate-spin mx-auto text-muted-foreground' />
          <p className='text-sm text-muted-foreground mt-4'>{t('loadingFriends')}</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className='bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl'>
        <CardHeader>
          <CardTitle className='text-xl font-bold'>
            <span className='!text-purple-700 dark:!text-purple-300'>{t('title')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className='p-8 text-center'>
          <div className='flex flex-col items-center space-y-4'>
            <div className='p-4 bg-error/10 rounded-full'>
              <Users className='h-12 w-12 text-error' />
            </div>
            <div>
              <h3 className='text-lg font-semibold text-foreground'>
                {t('failedToLoad')}
              </h3>
              <p className='text-sm text-muted-foreground mt-1'>
                {t('failedDescription')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!friends || friends.length === 0) {
    return (
      <Card className='bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl'>
        <CardHeader>
          <CardTitle className='text-xl font-bold'>
            <span className='!text-purple-700 dark:!text-purple-300'>{t('title')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className='p-8 text-center'>
          <div className='flex flex-col items-center space-y-4'>
            <div className='p-4 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-full'>
              <Users className='h-12 w-12 text-purple-600 dark:text-purple-400' />
            </div>
            <div>
              <h3 className='text-lg font-semibold text-foreground'>
                {isOwnProfile ? t('noFriends') : t('noFriendsToShow')}
              </h3>
              <p className='text-sm text-muted-foreground mt-1'>
                {isOwnProfile
                  ? t('startConnecting')
                  : t('userHasNoFriends')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className='bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl'>
      <CardHeader>
        <CardTitle className='text-xl font-bold flex items-center justify-between'>
          <span className='!text-purple-700 dark:!text-purple-300'>{t('title')}</span>
          <span className='text-sm font-normal text-muted-foreground'>
            {t('friendCount', { count: friends.length })}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          {friends.map((friend) => {
            const userName = friend.nickname || friend.email?.split('@')[0] || 'Unknown';
            const userInitials = friend.nickname
              ? friend.nickname.charAt(0).toUpperCase()
              : friend.email?.charAt(0).toUpperCase() || '?';
            const profileUrl = `/profile/${friend.slug ?? friend.id}`;

            return (
              <Link
                key={friend.id}
                href={profileUrl}
                className='group cursor-pointer'
              >
                <div className='flex items-center space-x-3 p-3 rounded-xl bg-white/50 dark:bg-gray-800/50 hover:bg-purple-50 dark:hover:bg-purple-900/20 border border-purple-100 dark:border-purple-800/30 transition-colors'>
                  <Avatar className='h-12 w-12'>
                    <AvatarImage
                      src={friend.profilePictureUrl}
                      alt={userName}
                    />
                    <AvatarFallback className='bg-profile-accent text-profile-accent-foreground'>
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>
                  <div className='flex-1 min-w-0'>
                    <p className='text-sm font-semibold text-foreground truncate group-hover:text-purple-700 dark:group-hover:text-purple-300 transition-colors'>
                      {userName}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};
