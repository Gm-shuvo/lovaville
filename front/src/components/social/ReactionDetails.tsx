'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePostReactions } from '@/hooks/api/useSocialApi';
// Removed unused useUser import
import { useAuth } from '@/hooks/useAuth';
import { useTranslations } from 'next-intl';
import type { PostResponseDto, ReactionTypeDto } from '@app/common/dto/social';

interface ReactionDetailsProps {
  post: PostResponseDto;
  isOpen: boolean;
  onClose: () => void;
}

// Use the backend DTO type directly
interface ReactionUser {
  id: string;
  nickname: string;
  profilePictureUrl?: string;
  reactionType: ReactionTypeDto;
  createdAt: Date;
}

const REACTION_ICONS = {
  LIKE: '👍',
  LOVE: '❤️',
  HAHA: '😂',
  WOW: '😮',
  SAD: '😢',
  ANGRY: '😠',
} as const;

// Removed unused REACTION_LABELS

function UserReactionItem({ reaction }: { reaction: ReactionUser }) {
  const t = useTranslations('social.reactions');
  const { user: currentUser } = useAuth();
  const isCurrentUser = currentUser && reaction.id === currentUser.id;

  const getInitials = () => {
    if (isCurrentUser && currentUser) {
      const name = currentUser.nickname || currentUser.fullName || currentUser.email || 'U';
      const parts = name.split(' ');
      if (parts.length >= 2) {
        return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
      }
      return name.substring(0, 2).toUpperCase();
    }
    // Use data from reaction (includes user info from backend)
    const name = reaction.nickname || 'U';
    const parts = name.split(' ');
    if (parts.length >= 2) {
      return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const getName = () => {
    if (isCurrentUser && currentUser) {
      return currentUser.nickname || currentUser.fullName || currentUser.email || t('you');
    }
    // Use data from reaction (includes user info from backend)
    return reaction.nickname || t('unknown');
  };

  return (
    <div className="flex items-center space-x-3 py-2">
      <Avatar className="h-10 w-10">
        <AvatarImage src={undefined} alt={getName()} />
        <AvatarFallback className="text-sm font-medium bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 text-purple-700 dark:text-purple-300">
          {getInitials()}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1">
        <p className="font-medium text-sm">{getName()}</p>
      </div>
      <span className="text-xl">{REACTION_ICONS[reaction.reactionType]}</span>
    </div>
  );
}

export function ReactionDetails({ post, isOpen, onClose }: ReactionDetailsProps) {
  const t = useTranslations('social.reactions');

  // Fetch detailed reaction data from backend
  const { data: reactionsData, isLoading, error } = usePostReactions(post.id, isOpen);

  // Use real data if available, otherwise fallback to basic info
  const reactionUsers = reactionsData?.reactions || [];
  const totalReactions = reactionsData?.totalCount || post.reactionsCount;
  const reactionCounts = reactionsData?.reactionCounts || {};

  // Group reactions by type
  const reactionGroups = reactionUsers.reduce((acc, reaction) => {
    if (!acc[reaction.reactionType]) {
      acc[reaction.reactionType] = [];
    }
    acc[reaction.reactionType].push(reaction);
    return acc;
  }, {} as Record<ReactionTypeDto, ReactionUser[]>);

  // Get reaction types sorted by count
  const sortedReactionTypes = Object.entries(reactionCounts)
    .sort(([, a], [, b]) => (b as number) - (a as number))
    .map(([type]) => type as ReactionTypeDto);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md mx-4 sm:mx-auto">
        <DialogHeader className="pb-4">
          <DialogTitle className="text-lg font-semibold">
            {t('title', { count: totalReactions })}
          </DialogTitle>
        </DialogHeader>

        {sortedReactionTypes.length > 1 ? (
          <Tabs defaultValue={sortedReactionTypes[0]} className="w-full">
            <TabsList className="flex w-full justify-start gap-1 h-auto p-1 bg-purple-50/50 dark:bg-purple-950/30">
              <TabsTrigger
                value="all"
                className="text-xs px-3 py-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:via-violet-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white rounded-md"
              >
                {t('all', { count: totalReactions })}
              </TabsTrigger>
              {sortedReactionTypes.map((type) => (
                <TabsTrigger
                  key={type}
                  value={type}
                  className="text-xs px-3 py-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:via-violet-600 data-[state=active]:to-indigo-600 data-[state=active]:text-white rounded-md"
                >
                  {REACTION_ICONS[type]} {(reactionCounts as Record<ReactionTypeDto, number>)[type] || 0}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="all" className="mt-4">
              <ScrollArea className="h-80">
                <div className="space-y-1">
                  {isLoading ? (
                    <div className="flex justify-center py-8">
                      <div className="text-sm text-muted-foreground">{t('loading')}</div>
                    </div>
                  ) : error ? (
                    <div className="flex justify-center py-8">
                      <div className="text-sm text-error">{t('failed')}</div>
                    </div>
                  ) : reactionUsers.length === 0 ? (
                    <div className="flex justify-center py-8">
                      <div className="text-sm text-muted-foreground">{t('noReactions')}</div>
                    </div>
                  ) : (
                    reactionUsers.map((reaction, index) => (
                      <UserReactionItem
                        key={index}
                        reaction={reaction}
                      />
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            {sortedReactionTypes.map((type) => (
              <TabsContent key={type} value={type} className="mt-4">
                <ScrollArea className="h-80">
                  <div className="space-y-1">
                    {reactionGroups[type].map((reaction, index) => (
                      <UserReactionItem
                        key={index}
                        reaction={reaction}
                      />
                    ))}
                  </div>
                </ScrollArea>
              </TabsContent>
            ))}
          </Tabs>
        ) : (
          // Single reaction type - no tabs needed
          <ScrollArea className="h-80">
            <div className="space-y-1">
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <div className="text-sm text-muted-foreground">{t('loading')}</div>
                </div>
              ) : error ? (
                <div className="flex justify-center py-8">
                  <div className="text-sm text-error">{t('failed')}</div>
                </div>
              ) : reactionUsers.length === 0 ? (
                <div className="flex justify-center py-8">
                  <div className="text-sm text-muted-foreground">{t('noReactions')}</div>
                </div>
              ) : (
                reactionUsers.map((reaction, index) => (
                  <UserReactionItem
                    key={index}
                    reaction={reaction}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
