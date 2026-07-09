'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useRelationshipStatus, useSocialApi } from '@/hooks/api/useSocialApi';
import { Check, Heart, MessageCircle, MoreHorizontal, UserMinus, UserPlus } from 'lucide-react';
import { useTranslations, useLocale } from 'next-intl';
import { useState } from 'react';
import { SendFriendRequestDialog } from './SendFriendRequestDialog';

interface RelationshipActionsProps {
  userId: string;
  userName: string;
  className?: string;
  variant?: 'compact' | 'full';
}

export function RelationshipActions({
  userId,
  userName,
  className = '',
  variant = 'full'
}: RelationshipActionsProps) {
  const t = useTranslations('social.relationships');
  const locale = useLocale();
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
      <Card className={`bg-card/60 backdrop-blur-sm border border-border/30 ${className}`}>
        <CardContent className="p-4">
          <div className="flex space-x-2">
            <div className="h-9 w-20 bg-muted animate-pulse rounded-md"></div>
            <div className="h-9 w-20 bg-muted animate-pulse rounded-md"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!relationship) return null;

  const isLoading = actionLoading || sendFriendRequest.isPending;

  if (variant === 'compact') {
    return (
      <div className={`flex space-x-2 ${className}`}>
        {/* Friend Actions */}
        {!relationship.isFriend && relationship.canSendFriendRequest && (
          <Button
            size="sm"
            onClick={() => setShowFriendRequestDialog(true)}
            disabled={isLoading}
            className="h-8 px-3 text-xs font-medium"
          >
            <UserPlus className="h-3 w-3 mr-1" />
            {t('addLovarino')}
          </Button>
        )}

        {relationship.hasPendingFriendRequest && (
          <Button
            size="sm"
            variant="outline"
            disabled
            className="h-8 px-3 text-xs font-medium text-muted-foreground"
          >
            <Check className="h-3 w-3 mr-1" />
            {t('requestSent')}
          </Button>
        )}

        {relationship.isFriend && (
          <Button
            size="sm"
            variant="outline"
            disabled
            className="h-8 px-3 text-xs font-medium text-muted-foreground"
          >
            <Heart className="h-3 w-3 mr-1" />
            {t('lovarinos')}
          </Button>
        )}

        {/* Follow Actions */}
        {!relationship.isFollowing && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleFollow}
            disabled={isLoading}
            className="h-8 px-3 text-xs font-medium"
          >
            {t('follow')}
          </Button>
        )}

        {relationship.isFollowing && (
          <Button
            size="sm"
            variant="outline"
            onClick={handleUnfollow}
            disabled={isLoading}
            className="h-8 px-3 text-xs font-medium"
          >
            <UserMinus className="h-3 w-3 mr-1" />
            {t('unfollow')}
          </Button>
        )}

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

  return (
    <Card className={`bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm ${className}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between space-x-4">
          <div className="flex space-x-3">
            {/* Friend Actions */}
            {!relationship.isFriend && relationship.canSendFriendRequest && (
              <Button
                onClick={() => setShowFriendRequestDialog(true)}
                disabled={isLoading}
                className="h-9 px-4 font-medium"
              >
                <UserPlus className="h-4 w-4 mr-2" />
                {t('addLovarino')}
              </Button>
            )}

            {relationship.hasPendingFriendRequest && (
              <Button
                variant="outline"
                disabled
                className="h-9 px-4 font-medium text-muted-foreground"
              >
                <Check className="h-4 w-4 mr-2" />
                {t('requestSent')}
              </Button>
            )}

            {relationship.isFriend && (
              <Button
                variant="outline"
                disabled
                className="h-9 px-4 font-medium text-muted-foreground"
              >
                <Heart className="h-4 w-4 mr-2" />
                {t('lovarinos')}
              </Button>
            )}

            {/* Follow Actions */}
            {!relationship.isFollowing && (
              <Button
                variant="outline"
                onClick={handleFollow}
                disabled={isLoading}
                className="h-9 px-4 font-medium"
              >
                {t('follow')}
              </Button>
            )}

            {relationship.isFollowing && (
              <Button
                variant="outline"
                onClick={handleUnfollow}
                disabled={isLoading}
                className="h-9 px-4 font-medium"
              >
                <UserMinus className="h-4 w-4 mr-2" />
                {t('unfollow')}
              </Button>
            )}
          </div>

          <div className="flex space-x-2">
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9"
            >
              <MessageCircle className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-9 w-9"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Relationship Status */}
        <div className="mt-3 text-sm text-muted-foreground">
          {relationship.isFollowedBy && relationship.isFollowing && (
            <span>{t('youFollowEachOther')}</span>
          )}
          {relationship.isFollowedBy && !relationship.isFollowing && (
            <span>{t('followsYou')}</span>
          )}
          {!relationship.isFollowedBy && relationship.isFollowing && (
            <span>{t('youFollow', { userName })}</span>
          )}
          {relationship.isFriend && relationship.friendshipDate && (
            <span className="ml-2">{t('lovarinosSince', { date: new Date(relationship.friendshipDate).toLocaleDateString(locale) })}</span>
          )}
        </div>
      </CardContent>

      <SendFriendRequestDialog
        open={showFriendRequestDialog}
        onOpenChange={setShowFriendRequestDialog}
        userName={userName}
        onSend={handleSendFriendRequest}
        isLoading={sendFriendRequest.isPending}
      />
    </Card>
  );
}
