'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { FriendRequestDto } from '@/hooks/api/useSocialApi';
import { useAcceptFriendRequest, useCancelFriendRequest, useDeclineFriendRequest } from '@/hooks/api/useSocialApi';
import { Check, Clock, X } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

interface FriendRequestCardProps {
  request: FriendRequestDto;
  type: 'received' | 'sent';
  className?: string;
}

export function FriendRequestCard({ request, type, className = '' }: FriendRequestCardProps) {
  const t = useTranslations('friends');
  const acceptRequest = useAcceptFriendRequest();
  const declineRequest = useDeclineFriendRequest();
  const cancelRequest = useCancelFriendRequest();

  const isLoading = acceptRequest.isPending || declineRequest.isPending || cancelRequest.isPending;

  const handleAccept = () => {
    acceptRequest.mutate({ requestId: request.id });
  };

  const handleDecline = () => {
    declineRequest.mutate({ requestId: request.id });
  };

  const handleCancel = () => {
    cancelRequest.mutate({ requestId: request.id });
  };

  // Get the relevant user info based on type
  const user = type === 'received' ? request.fromUser : request.toUser;

  if (!user) return null;

  const userInitials = user.nickname?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?';
  const userName = user.nickname || user.email?.split('@')[0] || 'Unknown';
  const profileUrl = `/profile/${user.slug ?? user.id}`;

  return (
    <Card className={`bg-card/60 backdrop-blur-sm border border-border/30 shadow-sm ${className}`}>
      <CardContent className="p-4">
        <div className="flex items-center space-x-4 group">
          {/* User Avatar - Clickable */}
          <Link href={profileUrl} className="shrink-0">
            <Avatar className="h-12 w-12 ring-2 ring-background cursor-pointer transition-transform group-hover:scale-105">
              <AvatarImage src={user.profilePictureUrl} alt={userName} />
              <AvatarFallback className="text-sm font-medium bg-primary/10 text-primary">
                {userInitials}
              </AvatarFallback>
            </Avatar>
          </Link>

          {/* User Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2">
              <Link href={profileUrl}>
                <h3 className="text-sm font-semibold text-foreground truncate hover:underline cursor-pointer">
                  {userName}
                </h3>
              </Link>
              {request.status === 'PENDING' && (
                <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{t('status.pending')}</span>
                </div>
              )}
            </div>

            {/* <p className="text-xs text-muted-foreground truncate">
              {user.email}
            </p> */}

            {request.message && (
              <p className="mt-2 text-sm text-foreground italic">
                {request.message}
              </p>
            )}

            <p className="text-xs text-muted-foreground mt-1">
              {type === 'received' ? t('requests.from') : t('requests.to')} {new Date(request.createdAt).toLocaleDateString()}
            </p>
          </div>

          {/* Actions */}
          <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2">
            {type === 'received' && request.status === 'PENDING' && (
              <>
                <Button
                  size="sm"
                  onClick={handleAccept}
                  disabled={isLoading}
                  className="h-8 px-3 text-xs font-medium"
                >
                  <Check className="h-3 w-3 mr-1" />
                  {t('actions.accept')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleDecline}
                  disabled={isLoading}
                  className="h-8 px-3 text-xs font-medium"
                >
                  <X className="h-3 w-3 mr-1" />
                  {t('actions.decline')}
                </Button>
              </>
            )}

            {type === 'sent' && request.status === 'PENDING' && (
              <Button
                size="sm"
                variant="outline"
                onClick={handleCancel}
                disabled={isLoading}
                className="h-8 px-3 text-xs font-medium"
              >
                <X className="h-3 w-3 mr-1" />
                {t('actions.cancel')}
              </Button>
            )}

            {request.status === 'ACCEPTED' && (
              <div className="flex items-center space-x-1 text-xs text-success">
                <Check className="h-3 w-3" />
                <span>{t('status.accepted')}</span>
              </div>
            )}

            {request.status === 'DECLINED' && (
              <div className="flex items-center space-x-1 text-xs text-error">
                <X className="h-3 w-3" />
                <span>{t('status.declined')}</span>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
