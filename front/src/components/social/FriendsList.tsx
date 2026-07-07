'use client';

import { useChatManager } from '@/components/messaging/ChatManager';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import type { UserWithRelationshipDto } from '@/hooks/api/useSocialApi';
import { useFriends, useRemoveFriend } from '@/hooks/api/useSocialApi';
import { MessageCircle, MoreHorizontal, Search, UserMinus, Users } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { useTranslations } from 'next-intl';

interface FriendsListProps {
  userId?: string;
  className?: string;
}

export function FriendsList({ userId, className = '' }: FriendsListProps) {
  const t = useTranslations('friends');
  const [searchQuery, setSearchQuery] = useState('');
  const { data: friends, isLoading, error } = useFriends(userId);

  const filteredFriends = friends?.filter((friend) =>
    friend.nickname?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  if (isLoading) {
    return (
      <Card className={`bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm ${className}`}>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Users className="h-5 w-5 text-primary" />
            <span>{t('list.title')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center space-x-4 p-3 rounded-lg">
              <div className="h-12 w-12 bg-muted animate-pulse rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 w-32 bg-muted animate-pulse rounded"></div>
                <div className="h-3 w-24 bg-muted animate-pulse rounded mt-2"></div>
              </div>
              <div className="h-8 w-20 bg-muted animate-pulse rounded"></div>
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={`bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm ${className}`}>
        <CardContent className="p-6 text-center">
          <p className="text-muted-foreground">{t('list.failedToLoad')}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Users className="h-5 w-5 text-primary" />
            <span>{t('list.title')}</span>
            {friends && friends.length > 0 && (
              <span className="text-sm text-muted-foreground">{t('list.count', { count: friends.length })}</span>
            )}
          </div>
        </CardTitle>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('search.placeholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </CardHeader>

      <CardContent>
        {filteredFriends.length === 0 ? (
          <div className="text-center py-8">
            {friends?.length === 0 ? (
              <div className="space-y-2">
                <Users className="h-8 w-8 text-muted-foreground mx-auto" />
                <p className="text-sm text-muted-foreground">{t('empty.noLovarinos')}</p>
                <p className="text-xs text-muted-foreground">
                  {t('empty.startConnecting')}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <Search className="h-8 w-8 text-muted-foreground mx-auto" />
                <p className="text-sm text-muted-foreground">{t('search.noResults')}</p>
                <p className="text-xs text-muted-foreground">
                  {t('search.tryDifferent')}
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredFriends.map((friend) => (
              <FriendCard key={friend.id} friend={friend} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

interface FriendCardProps {
  friend: UserWithRelationshipDto;
}

function FriendCard({ friend }: FriendCardProps) {
  const t = useTranslations('friends');
  const userInitials = friend.nickname?.charAt(0).toUpperCase() || friend.email?.charAt(0).toUpperCase() || '?';
  const userName = friend.nickname || friend.email?.split('@')[0] || 'Unknown';
  const profileUrl = `/profile/${friend.slug ?? friend.id}`;
  const { openChat } = useChatManager();
  const removeFriendMutation = useRemoveFriend();

  const handleRemoveFriend = () => {
    if (confirm(t('actions.confirmRemove', { name: userName }))) {
      removeFriendMutation.mutate({ friendId: friend.id });
    }
  };

  return (
    <TooltipProvider>
      <div className="flex items-center space-x-4 p-3 rounded-lg hover:bg-muted/40 transition-colors group">
        <Link href={profileUrl} className="shrink-0">
          <Avatar className="h-12 w-12 ring-2 ring-background cursor-pointer transition-transform group-hover:scale-105">
            <AvatarImage src={friend.profilePictureUrl} alt={userName} />
            <AvatarFallback className="text-sm font-medium bg-primary/10 text-primary">
              {userInitials}
            </AvatarFallback>
          </Avatar>
        </Link>

        <Link href={profileUrl} className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-foreground truncate hover:underline cursor-pointer">
            {userName}
          </h3>
          <p className="text-xs text-muted-foreground">
            {t('list.lovarinosSince', { date: new Date(friend.relationshipDate).toLocaleDateString() })}
          </p>
        </Link>

        <div className="flex space-x-2">
          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0"
                  onClick={() => openChat(friend.id, userName, friend.profilePictureUrl)}
                >
                  <MessageCircle className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>{t('actions.message', { name: friend.nickname || 'user' })}</p>
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="opacity-0 group-hover:opacity-100 transition-opacity">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onClick={handleRemoveFriend}
                  disabled={removeFriendMutation.isPending}
                  className="text-destructive focus:text-destructive"
                >
                  <UserMinus className="h-4 w-4 mr-2" />
                  {t('actions.removeFriend')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
