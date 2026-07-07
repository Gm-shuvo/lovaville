'use client';

import { PostCard } from '@/components/social/PostCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useUserPosts } from '@/hooks/api/useSocialApi';
import { FileText, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

interface ProfilePostsProps {
  userId: string;
  isOwnProfile: boolean;
  isProfileVisible: boolean;
}

export function ProfilePosts({ userId, isOwnProfile, isProfileVisible }: ProfilePostsProps) {
  const t = useTranslations('profile.posts');
  const [postsLimit, setPostsLimit] = useState(3); // Start with 3 posts

  const {
    data: postsData,
    isLoading,
    error,
    refetch
  } = useUserPosts(userId, isProfileVisible);

  const handleLoadMore = () => {
    setPostsLimit(prev => prev + 3); // Load 3 more posts
  };

  const handlePostDeleted = (postId: string) => {
    if (postId) {
      refetch();
    }
  };

  if (!isProfileVisible) {
    return (
      <Card className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl">
        <CardContent className="p-8 text-center">
          <div className="space-y-4">
            <div className="p-3 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-full w-fit mx-auto">
              <FileText className="h-8 w-8 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                {t('privatePosts')}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {t('privateDescription')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl">
        <CardHeader>
          <CardTitle className="text-xl font-bold">
            <span className="!text-purple-700 dark:!text-purple-300">{t('title')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Loading skeletons */}
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="animate-pulse">
              <Card className="bg-card/60 backdrop-blur-sm">
                <CardContent className="p-6">
                  <div className="flex space-x-3">
                    <div className="h-10 w-10 bg-muted rounded-full"></div>
                    <div className="flex-1 space-y-3">
                      <div className="h-4 bg-muted rounded w-3/4"></div>
                      <div className="h-4 bg-muted rounded w-1/2"></div>
                      <div className="h-32 bg-muted rounded"></div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl">
        <CardContent className="p-8 text-center">
          <div className="space-y-4">
            <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full w-fit mx-auto">
              <FileText className="h-8 w-8 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                {t('failedToLoad')}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {t('failedDescription')}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="mt-3"
              >
                {t('tryAgain')}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const posts = postsData?.posts || [];
  const displayedPosts = posts.slice(0, postsLimit);
  const hasMorePosts = posts.length > postsLimit;

  if (posts.length === 0) {
    return (
      <Card className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl">
        <CardHeader>
          <CardTitle className="text-xl font-bold">
            <span className="!text-purple-700 dark:!text-purple-300">{t('title')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-8 text-center">
          <div className="space-y-4">
            <div className="p-4 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-full w-fit mx-auto">
              <FileText className="h-12 w-12 text-purple-600 dark:text-purple-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                {isOwnProfile ? t('youHaventPosted') : t('noPosts')}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                {isOwnProfile
                  ? t('shareFirstPost')
                  : t('userHasNoPosts')
                }
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl">
      <CardHeader>
        <CardTitle className="text-xl font-bold flex items-center justify-between">
          <span className="!text-purple-700 dark:!text-purple-300">{t('title')}</span>
          <span className="text-sm font-normal text-muted-foreground">
            {t('postCount', { count: posts.length })}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Posts list */}
        <div className="space-y-6">
          {displayedPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onPostDeleted={handlePostDeleted}
              className="bg-background/50 backdrop-blur-sm border-border/40"
            />
          ))}
        </div>

        {/* Load more button */}
        {hasMorePosts && (
          <div className="flex justify-center pt-4">
            <Button
              variant="outline"
              size="lg"
              onClick={handleLoadMore}
              className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm hover:bg-purple-50 dark:hover:bg-purple-900/30 border-purple-200 dark:border-purple-800 hover:border-purple-400 dark:hover:border-purple-600 text-purple-700 dark:text-purple-300 transition-all duration-200"
            >
              <Loader2 className="h-4 w-4 mr-2 animate-spin opacity-0" />
              {t('seeMorePosts')}
            </Button>
          </div>
        )}

        {/* Show all posts indicator */}
        {!hasMorePosts && posts.length > 3 && (
          <div className="text-center pt-4">
            <p className="text-sm text-muted-foreground">
              {t('seenAllPosts')}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
