'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useFeed } from '@/hooks/api/useSocialApi';
import { cn } from '@/lib/utils';
import { Globe, RefreshCw, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { PostCard } from './PostCard';
import { PostComposer } from './PostComposer';
import { OfficialVideoFeed } from './OfficialVideoFeed';

interface FeedProps {
  className?: string;
  showComposer?: boolean;
}

type FeedType = 'GLOBAL' | 'CONNECTIONS';

export function Feed({ className = '', showComposer = true }: FeedProps) {
  const t = useTranslations('feed');
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<FeedType>('GLOBAL');

  // Map new feed types to existing API types
  const apiFeedType = activeTab === 'GLOBAL' ? 'FOR_YOU' : 'FOLLOWING';

  const {
    data: feed,
    isLoading,
    error,
    refetch
  } = useFeed(apiFeedType);


  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refetch();
    } finally {
      setRefreshing(false);
    }
  };

  const handlePostCreated = () => {
    // Automatically refresh feed when a new post is created
    refetch();
  };

  const handlePostDeleted = (postId: string) => {
    if (postId) {
      // Refresh feed when a post is deleted
      refetch();
    }
  };

  if (isLoading) {
    return (
      <div className={cn('space-y-6', className)}>
        {showComposer && (
          <div className="animate-pulse">
            <Card className="bg-card/60 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex space-x-3">
                  <div className="h-10 w-10 bg-muted rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-12 bg-muted rounded-lg"></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Loading skeleton for posts */}
        <div className="space-y-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="bg-card/60 backdrop-blur-sm animate-pulse">
              <CardContent className="p-6 space-y-4">
                <div className="flex space-x-3">
                  <div className="h-10 w-10 bg-muted rounded-full"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-32 bg-muted rounded"></div>
                    <div className="h-3 w-24 bg-muted rounded"></div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-full bg-muted rounded"></div>
                  <div className="h-4 w-3/4 bg-muted rounded"></div>
                </div>
                <div className="h-48 bg-muted rounded-lg"></div>
                <div className="flex justify-around pt-4">
                  <div className="h-8 w-16 bg-muted rounded"></div>
                  <div className="h-8 w-20 bg-muted rounded"></div>
                  <div className="h-8 w-16 bg-muted rounded"></div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={cn('space-y-6', className)}>
        {showComposer && (
          <PostComposer onPostCreated={handlePostCreated} />
        )}

        <Card className="bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
          <CardContent className="p-6 text-center">
            <div className="space-y-4">
              <div className="space-y-2">
                <h3 className="text-lg font-semibold text-foreground">
                  {t('error.title')}
                </h3>
                <p className="text-muted-foreground">
                  {t('error.message')}
                </p>
              </div>

              <Button
                onClick={handleRefresh}
                disabled={refreshing}
                variant="outline"
              >
                <RefreshCw className={cn('h-4 w-4 mr-2', refreshing && 'animate-spin')} />
                {t('error.tryAgain')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className={cn('space-y-4 sm:space-y-6', className)}>
      {/* Post Composer */}
      {showComposer && (
        <PostComposer onPostCreated={handlePostCreated} />
      )}

      <OfficialVideoFeed />

      {/* Modern Feed Header with Tabs */}
      <div className="space-y-3 sm:space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl font-semibold text-foreground">{t('title')}</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="text-muted-foreground hover:text-foreground rounded-full h-8 px-2 sm:h-9 sm:px-3"
          >
            <RefreshCw className={cn('h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2', refreshing && 'animate-spin')} />
            <span className="text-xs sm:text-sm hidden xs:inline">{t('refresh')}</span>
          </Button>
        </div>

        {/* Modern Tab Navigation */}
        <div className="flex space-x-1 bg-purple-100/50 dark:bg-gray-800/50 rounded-xl sm:rounded-2xl p-1">
          <Button
            variant={activeTab === 'GLOBAL' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('GLOBAL')}
            className={cn(
              'flex-1 rounded-lg sm:rounded-xl transition-all duration-200 font-medium h-8 sm:h-9',
              activeTab === 'GLOBAL'
                ? 'bg-white dark:bg-gray-700 text-purple-700 dark:text-purple-300 shadow-sm'
                : 'text-muted-foreground hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-gray-700/50'
            )}
          >
            <Globe className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            <span className="text-xs sm:text-sm">{t('tabs.global')}</span>
          </Button>
          <Button
            variant={activeTab === 'CONNECTIONS' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setActiveTab('CONNECTIONS')}
            className={cn(
              'flex-1 rounded-lg sm:rounded-xl transition-all duration-200 font-medium h-8 sm:h-9',
              activeTab === 'CONNECTIONS'
                ? 'bg-white dark:bg-gray-700 text-purple-700 dark:text-purple-300 shadow-sm'
                : 'text-muted-foreground hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-gray-700/50'
            )}
          >
            <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
            <span className="text-xs sm:text-sm">{t('tabs.connections')}</span>
          </Button>
        </div>
      </div>

      {/* Posts */}
      {feed?.posts && feed.posts.length > 0 ? (
        <div className="space-y-4 sm:space-y-6">
          {feed.posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onPostDeleted={handlePostDeleted}
            />
          ))}

          {/* Load More Button */}
          {feed.hasMore && (
            <div className="flex justify-center">
              <Button variant="outline" size="lg" className="h-10 sm:h-12 px-4 sm:px-6">
                <span className="text-sm sm:text-base">{t('actions.loadMore')}</span>
              </Button>
            </div>
          )}
        </div>
      ) : (
        <Card className="bg-gradient-to-br from-background to-muted/10 border border-border/40 shadow-sm rounded-xl sm:rounded-2xl">
          <CardContent className="p-4 sm:p-6 lg:p-8 text-center">
            <div className="space-y-4 sm:space-y-6">
              <div className="space-y-2 sm:space-y-3">
                {activeTab === 'GLOBAL' ? (
                  <>
                    <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto bg-gradient-to-br from-primary/20 to-secondary/20 rounded-full flex items-center justify-center">
                      <Globe className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-foreground">
                      {t('empty.global.title')}
                    </h3>
                    <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto px-2 sm:px-0">
                      {t('empty.global.message')}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto bg-gradient-to-br from-blue-500/20 to-indigo-500/20 rounded-full flex items-center justify-center">
                      <Users className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-foreground">
                      {t('empty.connections.title')}
                    </h3>
                    <p className="text-sm sm:text-base text-muted-foreground max-w-md mx-auto px-2 sm:px-0">
                      {t('empty.connections.message')}
                    </p>
                  </>
                )}
              </div>

              <div className="flex flex-col sm:flex-row justify-center gap-2 sm:gap-3 lg:gap-4">
                <Button variant="outline" className="rounded-lg sm:rounded-xl h-9 sm:h-10">
                  <Users className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  <span className="text-xs sm:text-sm">{t('actions.findPeople')}</span>
                </Button>
                <Button className="rounded-lg sm:rounded-xl bg-gradient-to-r from-primary to-primary/90 h-9 sm:h-10">
                  <Globe className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  <span className="text-xs sm:text-sm">{t('actions.createPost')}</span>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
