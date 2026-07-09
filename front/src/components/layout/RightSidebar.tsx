'use client';

import { useChatManager } from '@/components/messaging/ChatManager';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  useFriends,
} from '@/hooks/api/useSocialApi';
import { UserActivityStatus, useSocket } from '@/hooks/useSocket';
import { LogCategory, logger } from '@/lib/logger';
import { useAuthStore } from '@/store/authStore';
import { MessageCircle, Users } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import React from 'react';

// Helper function to get activity status color
const getActivityStatusColor = (activityStatus: UserActivityStatus): string => {
  switch (activityStatus) {
    case UserActivityStatus.ACTIVE:
      return 'bg-success'; // Green for active
    case UserActivityStatus.IDLE:
      return 'bg-muted-foreground'; // Gray for idle
    case UserActivityStatus.TYPING:
      return 'bg-info'; // Blue for typing
    case UserActivityStatus.AWAY:
      return 'bg-warning'; // Brown/amber for away
    default:
      return 'bg-muted'; // Default gray
  }
};

// Helper function to get status text
const getActivityStatusText = (activityStatus: UserActivityStatus, t: ReturnType<typeof useTranslations>): string => {
  switch (activityStatus) {
    case UserActivityStatus.ACTIVE:
      return t('activityStatus.active');
    case UserActivityStatus.IDLE:
      return t('activityStatus.idle');
    case UserActivityStatus.TYPING:
      return t('activityStatus.typing');
    case UserActivityStatus.AWAY:
      return t('activityStatus.away');
    default:
      return t('activityStatus.unknown');
  }
};

// Helper function to get activity status text color
const getActivityStatusTextColor = (activityStatus: UserActivityStatus): string => {
  switch (activityStatus) {
    case UserActivityStatus.ACTIVE:
      return 'text-success'; // Green text for active
    case UserActivityStatus.IDLE:
      return 'text-muted-foreground'; // Gray text for idle
    case UserActivityStatus.TYPING:
      return 'text-info'; // Blue text for typing
    case UserActivityStatus.AWAY:
      return 'text-warning'; // Brown/amber text for away
    default:
      return 'text-muted-foreground'; // Default gray text
  }
};

// Helper function to format last active time
const formatLastActive = (lastActiveAt: string, t: ReturnType<typeof useTranslations>): string => {
  const date = new Date(lastActiveAt);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return t('time.justNow');
  if (diffInSeconds < 3600) return t('time.minutesAgo', { minutes: Math.floor(diffInSeconds / 60) });
  if (diffInSeconds < 86400) return t('time.hoursAgo', { hours: Math.floor(diffInSeconds / 3600) });
  return t('time.daysAgo', { days: Math.floor(diffInSeconds / 86400) });
};

export function RightSidebar() {
  const t = useTranslations('rightSidebar');
  const { getUserId } = useAuthStore();
  const currentUserId = getUserId();
  const { openChat } = useChatManager();

  // Socket integration for real-time presence
  const { presence, status: socketStatus } = useSocket();

  // Get user's friends for online status
  const { data: friends = [], isLoading: friendsLoading } = useFriends(
    currentUserId || undefined,
  );

  // Get trending hashtags
  // const { data: trendingData, isLoading: hashtagsLoading } = useTrendingHashtags(8);

  // The server should automatically broadcast presence changes to friends.
  // React.useEffect(() => {
  //   if (socketStatus.connected) {
  //     console.log('🔄 RightSidebar connected - expecting automatic presence broadcasts from server');
  //     // Only get initial state, then rely on real-time socket events
  //     getFriendsPresence();
  //   }
  //   // Note: Intentionally not including getFriendsPresence dependency since it's stable and we only want this to run on connection change
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, [socketStatus.connected]);

  // Create a map of friend presence data by user ID for quick lookup
  const friendPresenceMap = React.useMemo(() => {
    const map = new Map();
    presence.friendsPresence.forEach(friendPresence => {
      map.set(friendPresence.userId, friendPresence);
    });
    return map;
  }, [presence.friendsPresence]);

  logger.debug(LogCategory.API, 'RightSidebar friendPresenceMap', {friendPresenceMap});

  // Show a subset of friends as "recently active" with real presence data
  const recentlyActiveFriends = friends.slice(0, 5);

  return (
    <aside className='hidden lg:block w-96 bg-background/80 backdrop-blur-sm border-l-2 border-purple-200/20 dark:border-border/20'>
      <div className='sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto p-6 space-y-6 scrollbar-modern'>
        {/* Socket Connection Status */}
        {process.env.NODE_ENV === 'development' && (
          <Card className='bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm'>
            <CardHeader className='pb-2'>
              <CardTitle className='text-sm flex items-center font-medium'>
                {t('socketStatus.title')}
              </CardTitle>
            </CardHeader>
            <CardContent className='pt-2'>
              <div className='flex items-center gap-2 text-xs'>
                <div className={`w-2 h-2 rounded-full ${socketStatus.connected ? 'bg-success' : 'bg-error'}`} />
                <span>{socketStatus.connected ? t('socketStatus.connected') : t('socketStatus.disconnected')}</span>
                {presence.friendsPresence.length > 0 && (
                  <span className='text-muted-foreground'>
                    • {t('socketStatus.friendsTracked', { count: presence.friendsPresence.length })}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Activity */}
        {/* <Card className='bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm'>
          <CardHeader className='pb-4'>
            <CardTitle className='text-base flex items-center font-semibold'>
              <Activity className='h-5 w-5 mr-3 text-primary' />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent className='space-y-4'>
            <div className='text-center py-4'>
              <Activity className='h-8 w-8 text-muted-foreground mx-auto mb-2' />
              <p className='text-sm text-muted-foreground'>
                Activity feed coming soon
              </p>
              <p className='text-xs text-muted-foreground'>
                See what your friends are up to
              </p>
            </div>
          </CardContent>
        </Card> */}

        {/* Trending Hashtags */}
        {/* <Card className='bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm'>
          <CardHeader className='pb-4'>
            <CardTitle className='text-base flex items-center font-semibold'>
              <TrendingUp className='h-5 w-5 mr-3 text-primary' />
              Trending Hashtags
            </CardTitle>
          </CardHeader>
          <CardContent className='space-y-3'>
            {hashtagsLoading ? (
              <div className='space-y-3'>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className='flex items-center space-x-3'>
                    <div className='w-8 h-8 bg-muted/50 rounded-full animate-pulse' />
                    <div className='flex-1 space-y-1'>
                      <div className='w-20 h-4 bg-muted/50 rounded animate-pulse' />
                      <div className='w-12 h-3 bg-muted/30 rounded animate-pulse' />
                    </div>
                  </div>
                ))}
              </div>
            ) : trendingData && trendingData.hashtags.length > 0 ? (
              <>
                {trendingData.hashtags.map((hashtag, index) => (
                  <Link
                    key={hashtag.tag}
                    href={`/explore/hashtag/${encodeURIComponent(hashtag.tag)}`}
                    className='flex items-center space-x-3 p-2 rounded-lg hover:bg-muted/50 transition-colors group'
                  >
                    <div className='flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center'>
                      <Hash className='h-4 w-4 text-primary' />
                    </div>
                    <div className='flex-1 min-w-0'>
                      <p className='text-sm font-medium text-foreground group-hover:text-primary transition-colors'>
                        #{hashtag.tag}
                      </p>
                      <p className='text-xs text-muted-foreground'>
                        {hashtag.count.toLocaleString()} post{hashtag.count !== 1 ? 's' : ''}
                      </p>
                    </div>
                    <div className='flex-shrink-0'>
                      <div className={`w-1.5 h-1.5 rounded-full ${
                        index < 3 ? 'bg-success' : index < 6 ? 'bg-warning' : 'bg-muted-foreground'
                      }`} />
                    </div>
                  </Link>
                ))}

                <Button
                  variant='ghost'
                  className='w-full h-9 text-sm text-primary hover:bg-primary/10 font-medium mt-2'
                  asChild
                >
                  <Link href='/explore/hashtags'>
                    Explore all hashtags
                  </Link>
                </Button>
              </>
            ) : (
              <div className='text-center py-4'>
                <Hash className='h-8 w-8 text-muted-foreground mx-auto mb-2' />
                <p className='text-sm text-muted-foreground'>
                  No trending hashtags yet
                </p>
                <p className='text-xs text-muted-foreground'>
                  Start creating posts with hashtags!
                </p>
              </div>
            )}
          </CardContent>
        </Card> */}

        {/* Friends with Real-time Presence */}
        <Card className='bg-card/60 backdrop-blur-sm border border-purple-200/30 dark:border-border/30 shadow-sm'>
          <CardHeader className='pb-4'>
            <CardTitle className='text-base flex items-center font-semibold !text-purple-700 dark:!text-purple-400'>
              <Users className='h-5 w-5 mr-3 text-purple-600 dark:text-purple-400' />
              {t('online.title')}
              {socketStatus.connected && presence.friendsPresence.length > 0 && (
                <span className='ml-2 text-xs bg-success/20 text-success px-2 py-1 rounded-full'>
                  {t('online.liveBadge')}
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className='space-y-4'>
            {friendsLoading ? (
              // Loading skeleton
              Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className='flex items-center space-x-4 p-2 rounded-lg'
                >
                  <div className='h-10 w-10 bg-muted animate-pulse rounded-full'></div>
                  <div className='flex-1'>
                    <div className='h-4 w-24 bg-muted animate-pulse rounded'></div>
                  </div>
                </div>
              ))
            ) : recentlyActiveFriends.length > 0 ? (
              <>
                {recentlyActiveFriends.map(friend => {
                  const userInitials = friend.nickname?.charAt(0).toUpperCase() || friend.email?.charAt(0).toUpperCase() || '?';
                  const userName = friend.nickname || friend.email?.split('@')[0] || t('friends.unknownUser');
                  const profileUrl = `/profile/${friend.slug ?? friend.id}`;

                  // Get real-time presence data for this friend
                  const friendPresence = friendPresenceMap.get(friend.id);
                  const isOnline = friendPresence?.status === 'online';
                  const activityStatus = friendPresence?.activityStatus || UserActivityStatus.AWAY;
                  const lastActiveAt = friendPresence?.lastActiveAt;

                  return (
                    <TooltipProvider key={friend.id}>
                      <div className='flex items-center space-x-3 p-2 rounded-lg hover:!bg-gradient-to-r hover:from-purple-100/30 hover:to-indigo-100/20 dark:hover:!bg-purple-900/20 transition-all duration-200 group'>
                        {/* Avatar - Clickable */}
                        <Link href={profileUrl} className='relative shrink-0'>
                          <Avatar className='h-10 w-10 ring-2 ring-purple-400/30 dark:ring-purple-500/20 cursor-pointer transition-transform hover:scale-105'>
                            <AvatarImage
                              src={friend.profilePictureUrl}
                              alt={userName}
                            />
                            <AvatarFallback className='text-sm font-medium bg-gradient-to-br from-purple-600 to-indigo-600 text-white'>
                              {userInitials}
                            </AvatarFallback>
                          </Avatar>
                          {/* Real-time presence indicator */}
                          {isOnline ? (
                            <div
                              className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-background shadow-sm ${getActivityStatusColor(activityStatus)}`}
                              title={`${getActivityStatusText(activityStatus, t)} ${lastActiveAt ? '• ' + formatLastActive(lastActiveAt, t) : ''}`}
                            />
                          ) : (
                            <div
                              className='absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-muted rounded-full border-2 border-background shadow-sm'
                              title={`${t('online.offline')} ${lastActiveAt ? '• ' + t('online.lastSeen', { time: formatLastActive(lastActiveAt, t) }) : ''}`}
                            />
                          )}
                        </Link>

                        {/* User Info - Clickable */}
                        <Link href={profileUrl} className='flex-1 min-w-0'>
                          <p className='text-sm font-semibold text-foreground truncate hover:underline cursor-pointer'>
                            {userName}
                          </p>
                          <p className='text-xs text-muted-foreground'>
                            {isOnline ? (
                              <span className='flex items-center gap-1'>
                                <span className={`${getActivityStatusTextColor(activityStatus)} font-medium`}>
                                  {getActivityStatusText(activityStatus, t)}
                                </span>
                                {lastActiveAt && activityStatus !== UserActivityStatus.ACTIVE && (
                                  <span className='text-muted-foreground'>• {formatLastActive(lastActiveAt, t)}</span>
                                )}
                              </span>
                            ) : (
                              <span className='text-muted-foreground'>
                                {t('online.offline')} {lastActiveAt ? `• ${formatLastActive(lastActiveAt, t)}` : ''}
                              </span>
                            )}
                          </p>
                        </Link>

                        {/* Message button */}
                        <div className='opacity-0 group-hover:opacity-100 transition-opacity'>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 hover:!bg-purple-100/40 dark:hover:!bg-purple-900/40 hover:!text-purple-700 dark:hover:!text-purple-400 transition-all"
                                onClick={() => openChat(friend.id, userName, friend.profilePictureUrl)}
                              >
                                <MessageCircle className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent side="left">
                              <p>{t('friends.messageTooltip', { name: friend.nickname || 'user' })}</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </div>
                    </TooltipProvider>
                  );
                })}

                {friends.length > 5 && (
                  <Button
                    variant='ghost'
                    className='w-full h-9 text-sm !text-purple-700 dark:!text-purple-400 hover:!bg-gradient-to-r hover:from-purple-100/40 hover:to-indigo-100/30 dark:hover:!bg-purple-900/30 font-medium transition-all duration-200'
                  >
                    {t('friends.seeAll', { count: friends.length })}
                  </Button>
                )}
              </>
            ) : (
              <div className='text-center py-4'>
                <Users className='h-8 w-8 text-muted-foreground mx-auto mb-2' />
                <p className='text-sm text-muted-foreground'>{t('friends.noFriendsTitle')}</p>
                <p className='text-xs text-muted-foreground'>
                  {t('friends.noFriendsDesc')}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </aside>
  );
}
