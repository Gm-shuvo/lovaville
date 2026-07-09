'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useTrendingHashtags } from '@/hooks/api/useSocialApi';
import { Hash, Search, TrendingUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';

export default function HashtagsExplorePage() {
  const t = useTranslations('explore.hashtags');
  const [searchTerm, setSearchTerm] = useState('');
  const { data: trendingData, isLoading } = useTrendingHashtags(20);

  // Filter hashtags based on search term
  const filteredHashtags = trendingData?.hashtags.filter(hashtag =>
    hashtag.tag.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted/30">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b border-border/20">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">{t('title')}</h1>
              <p className="text-muted-foreground">{t('description')}</p>
            </div>
            <div className="flex items-center space-x-3">
              <TrendingUp className="h-8 w-8 text-primary" />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Search */}
        <Card className="mb-6 bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
          <CardContent className="p-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-12 text-base bg-background/50"
              />
            </div>
          </CardContent>
        </Card>

        {/* Trending Section */}
        <Card className="mb-6 bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl flex items-center font-semibold">
              <TrendingUp className="h-6 w-6 mr-3 text-primary" />
              {t('trendingNow')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="p-4 border border-border/30 rounded-xl">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-muted/50 rounded-full animate-pulse" />
                      <div className="flex-1 space-y-2">
                        <div className="w-20 h-4 bg-muted/50 rounded animate-pulse" />
                        <div className="w-16 h-3 bg-muted/30 rounded animate-pulse" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredHashtags.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredHashtags.map((hashtag, index) => (
                  <Link
                    key={hashtag.tag}
                    href={`/explore/hashtag/${encodeURIComponent(hashtag.tag)}`}
                    className="p-4 border border-border/30 rounded-xl hover:bg-muted/30 transition-colors group"
                  >
                    <div className="flex items-center space-x-3">
                      <div className="flex-shrink-0 w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                        <Hash className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                          #{hashtag.tag}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {t('postCount', { count: hashtag.count })}
                        </p>
                      </div>
                      <div className="flex-shrink-0 flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${
                          index < 3 ? 'bg-success' : index < 6 ? 'bg-warning' : 'bg-muted-foreground'
                        }`} />
                        {index < 3 && (
                          <span className="text-xs font-medium text-success">{t('hot')}</span>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : searchTerm ? (
              <div className="text-center py-8">
                <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t('noHashtagsFound.title')}</h3>
                <p className="text-muted-foreground">
                  {t('noHashtagsFound.description', { term: searchTerm })}
                </p>
              </div>
            ) : (
              <div className="text-center py-8">
                <Hash className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">{t('noTrending.title')}</h3>
                <p className="text-muted-foreground mb-4">
                  {t('noTrending.description')}
                </p>
                <Button variant="outline" asChild>
                  <Link href="/">
                    {t('noTrending.cta')}
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* How Hashtags Work */}
        <Card className="bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">{t('howItWorks.title')}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Hash className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-medium">{t('howItWorks.create.title')}</h4>
                    <p className="text-sm text-muted-foreground">
                      {t('howItWorks.create.description')}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-success/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <TrendingUp className="h-4 w-4 text-success" />
                  </div>
                  <div>
                    <h4 className="font-medium">{t('howItWorks.discover.title')}</h4>
                    <p className="text-sm text-muted-foreground">
                      {t('howItWorks.discover.description')}
                    </p>
                  </div>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-warning/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Search className="h-4 w-4 text-warning" />
                  </div>
                  <div>
                    <h4 className="font-medium">{t('howItWorks.trends.title')}</h4>
                    <p className="text-sm text-muted-foreground">
                      {t('howItWorks.trends.description')}
                    </p>
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <div className="w-8 h-8 bg-info/10 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <Hash className="h-4 w-4 text-info" />
                  </div>
                  <div>
                    <h4 className="font-medium">{t('howItWorks.connect.title')}</h4>
                    <p className="text-sm text-muted-foreground">
                      {t('howItWorks.connect.description')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
