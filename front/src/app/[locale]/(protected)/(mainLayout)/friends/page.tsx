'use client';

import { FriendRequestCard } from '@/components/social/FriendRequestCard';
import { FriendsList } from '@/components/social/FriendsList';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useReceivedFriendRequests, useSentFriendRequests, useSocialStats } from '@/hooks/api/useSocialApi';
import { useAuthStore } from '@/store/authStore';
import { Heart, Inbox, Send, UserPlus, Users } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

export default function FriendsPage() {
  const t = useTranslations('friends');
  const { getUserId } = useAuthStore();
  const userId = getUserId();
  const { data: receivedRequests, isLoading: receivedLoading } = useReceivedFriendRequests();
  const { data: sentRequests, isLoading: sentLoading } = useSentFriendRequests();
  const { data: socialStats } = useSocialStats(userId || undefined);

  const pendingReceivedCount = receivedRequests?.filter(req => req.status === 'PENDING').length || 0;
  const pendingSentCount = sentRequests?.filter(req => req.status === 'PENDING').length || 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{t('title')}</h1>
          <p className="text-muted-foreground">
            {t('subtitle')}
          </p>
        </div>
        <Link href="/find-friends">
          <Button className="h-10 px-4 font-medium">
            <UserPlus className="h-4 w-4 mr-2" />
            {t('findLovarinos')}
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      {socialStats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Heart className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{socialStats.friendsCount}</p>
                  <p className="text-sm text-muted-foreground">{t('stats.lovarinos')}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Users className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{socialStats.followersCount}</p>
                  <p className="text-sm text-muted-foreground">{t('stats.followers')}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <UserPlus className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-foreground">{socialStats.followingCount}</p>
                  <p className="text-sm text-muted-foreground">{t('stats.following')}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Main Content Tabs */}
      <Tabs defaultValue="friends" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="friends" className="flex items-center space-x-2">
            <Heart className="h-4 w-4" />
            <span>{t('tabs.lovarinos')}</span>
          </TabsTrigger>
          <TabsTrigger value="received" className="flex items-center space-x-2">
            <Inbox className="h-4 w-4" />
            <span>{t('tabs.requests')}</span>
            {pendingReceivedCount > 0 && (
              <Badge variant="destructive" className="ml-1 h-5 min-w-[1.25rem] text-xs">
                {pendingReceivedCount}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="sent" className="flex items-center space-x-2">
            <Send className="h-4 w-4" />
            <span>{t('tabs.sent')}</span>
            {pendingSentCount > 0 && (
              <Badge variant="secondary" className="ml-1 h-5 min-w-[1.25rem] text-xs">
                {pendingSentCount}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Friends Tab */}
        <TabsContent value="friends" className="space-y-4">
          <FriendsList userId={userId || undefined} />
        </TabsContent>

        {/* Received Requests Tab */}
        <TabsContent value="received" className="space-y-4">
          <Card className="bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Inbox className="h-5 w-5 text-primary" />
                <span>{t('requests.title')}</span>
                {receivedRequests && receivedRequests.length > 0 && (
                  <span className="text-sm text-muted-foreground">{t('requests.count', { count: receivedRequests.length })}</span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {receivedLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center space-x-4 p-4 rounded-lg border border-border/30">
                      <div className="h-12 w-12 bg-muted animate-pulse rounded-full"></div>
                      <div className="flex-1">
                        <div className="h-4 w-32 bg-muted animate-pulse rounded"></div>
                        <div className="h-3 w-24 bg-muted animate-pulse rounded mt-2"></div>
                      </div>
                      <div className="h-8 w-20 bg-muted animate-pulse rounded"></div>
                    </div>
                  ))}
                </div>
              ) : receivedRequests?.length === 0 ? (
                <div className="text-center py-8">
                  <Inbox className="h-8 w-8 text-muted-foreground mx-auto mb-4" />
                  <p className="text-sm text-muted-foreground">{t('empty.noRequests')}</p>
                  <p className="text-xs text-muted-foreground">
                    {t('empty.requestsDescription')}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {receivedRequests?.map((request) => (
                    <FriendRequestCard
                      key={request.id}
                      request={request}
                      type="received"
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sent Requests Tab */}
        <TabsContent value="sent" className="space-y-4">
          <Card className="bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Send className="h-5 w-5 text-primary" />
                <span>{t('requests.sentTitle')}</span>
                {sentRequests && sentRequests.length > 0 && (
                  <span className="text-sm text-muted-foreground">{t('requests.count', { count: sentRequests.length })}</span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {sentLoading ? (
                <div className="space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="flex items-center space-x-4 p-4 rounded-lg border border-border/30">
                      <div className="h-12 w-12 bg-muted animate-pulse rounded-full"></div>
                      <div className="flex-1">
                        <div className="h-4 w-32 bg-muted animate-pulse rounded"></div>
                        <div className="h-3 w-24 bg-muted animate-pulse rounded mt-2"></div>
                      </div>
                      <div className="h-8 w-20 bg-muted animate-pulse rounded"></div>
                    </div>
                  ))}
                </div>
              ) : sentRequests?.length === 0 ? (
                <div className="text-center py-8">
                  <Send className="h-8 w-8 text-muted-foreground mx-auto mb-4" />
                  <p className="text-sm text-muted-foreground">{t('empty.noSentRequests')}</p>
                  <p className="text-xs text-muted-foreground">
                    {t('empty.sentDescription')}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {sentRequests?.map((request) => (
                    <FriendRequestCard
                      key={request.id}
                      request={request}
                      type="sent"
                    />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
