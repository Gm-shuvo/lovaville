'use client';

import { PostCard } from '@/components/social/PostCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePostsByHashtag } from '@/hooks/api/useSocialApi';
import { PostResponseDto } from '@app/common/client';
import { ArrowLeft, Hash, TrendingUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';

export default function HashtagPage() {
  const t = useTranslations('explore.hashtag');
  const params = useParams();
  const router = useRouter();
  const hashtag = decodeURIComponent(params.hashtag as string);

  const { data: postsData, isLoading, error } = usePostsByHashtag(hashtag);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/30">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border/20">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.back()}
              className="h-9 w-9 p-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                <Hash className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">#{hashtag}</h1>
                {postsData && (
                  <p className="text-sm text-muted-foreground">
                    {t('postCount', { count: postsData.posts.length })}
                    {postsData.hasMore && ` ${t('showingRecent')}`}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Hashtag Stats Card */}
        <Card className="mb-6 bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg flex items-center font-semibold">
              <TrendingUp className="h-5 w-5 mr-3 text-primary" />
              {t('about', { hashtag })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-primary">
                    {postsData?.posts.length || 0}
                  </div>
                  <div className="text-sm text-muted-foreground">{t('stats.posts')}</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-success">
                    {postsData?.hasMore ? t('stats.active') : t('stats.recent')}
                  </div>
                  <div className="text-sm text-muted-foreground">{t('stats.status')}</div>
                </div>
              </div>
              <div className="flex space-x-2">
                <Button variant="outline" size="sm" asChild>
                  <Link href="/explore/hashtags">
                    {t('exploreMore')}
                  </Link>
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Posts */}
        <div className="space-y-6">
          {isLoading ? (
            // Loading skeleton
            <div className="space-y-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i} className="bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
                  <CardContent className="p-6">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-12 h-12 bg-muted/50 rounded-full animate-pulse" />
                      <div className="space-y-2">
                        <div className="w-32 h-4 bg-muted/50 rounded animate-pulse" />
                        <div className="w-20 h-3 bg-muted/30 rounded animate-pulse" />
                      </div>
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="w-full h-4 bg-muted/50 rounded animate-pulse" />
                      <div className="w-3/4 h-4 bg-muted/30 rounded animate-pulse" />
                    </div>
                    <div className="flex space-x-6">
                      <div className="w-16 h-8 bg-muted/30 rounded animate-pulse" />
                      <div className="w-16 h-8 bg-muted/30 rounded animate-pulse" />
                      <div className="w-16 h-8 bg-muted/30 rounded animate-pulse" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : error ? (
            // Error state
            <Card className="bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
              <CardContent className="p-8 text-center">
                <Hash className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t('error.title')}</h3>
                <p className="text-muted-foreground mb-4">
                  {t('error.description', { hashtag })}
                </p>
                <Button variant="outline" onClick={() => window.location.reload()}>
                  {t('error.retry')}
                </Button>
              </CardContent>
            </Card>
          ) : postsData && postsData.posts.length > 0 ? (
            // Posts list
            <>
              {postsData.posts.map((post: PostResponseDto) => (
                <PostCard key={post.id} post={post} />
              ))}

              {postsData.hasMore && (
                <div className="text-center">
                  <Button variant="outline" className="bg-card/60 backdrop-blur-sm">
                    {t('loadMore')}
                  </Button>
                </div>
              )}
            </>
          ) : (
            // Empty state
            <Card className="bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
              <CardContent className="p-8 text-center">
                <Hash className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t('empty.title')}</h3>
                <p className="text-muted-foreground mb-4">
                  {t('empty.description', { hashtag })}
                </p>
                <Button variant="outline" asChild>
                  <Link href="/">
                    {t('empty.cta')}
                  </Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
