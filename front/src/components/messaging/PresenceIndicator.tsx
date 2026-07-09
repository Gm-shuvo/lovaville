'use client';

import { UserActivityStatus, useSocket } from '@/hooks/useSocket';
import { cn } from '@/lib/utils';
import { useMemo } from 'react';

// Helper function to get activity status color (same as RightSidebar)
const getActivityStatusColor = (activityStatus: UserActivityStatus): string => {
  switch (activityStatus) {
    case UserActivityStatus.ACTIVE:
      return 'bg-green-500'; // Green for active
    case UserActivityStatus.IDLE:
      return 'bg-gray-400'; // Gray for idle
    case UserActivityStatus.TYPING:
      return 'bg-blue-500'; // Blue for typing
    case UserActivityStatus.AWAY:
      return 'bg-yellow-500'; // Yellow for away
    default:
      return 'bg-gray-400'; // Default gray
  }
};

// Helper function to get status text
const getActivityStatusText = (activityStatus: UserActivityStatus): string => {
  switch (activityStatus) {
    case UserActivityStatus.ACTIVE:
      return 'Active';
    case UserActivityStatus.IDLE:
      return 'Idle';
    case UserActivityStatus.TYPING:
      return 'Typing';
    case UserActivityStatus.AWAY:
      return 'Away';
    default:
      return 'Unknown';
  }
};

// Helper function to format last active time (same as RightSidebar)
const formatLastActive = (lastActiveAt: string): string => {
  const date = new Date(lastActiveAt);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
};

interface PresenceIndicatorProps {
  userId: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showOffline?: boolean; // Whether to show indicator when user is offline
}

export function PresenceIndicator({
  userId,
  className,
  size = 'md',
  showOffline = true
}: PresenceIndicatorProps) {
  const { presence } = useSocket();

  // Create a map of friend presence data by user ID for quick lookup
  const friendPresenceMap = useMemo(() => {
    const map = new Map();
    presence.friendsPresence.forEach(friendPresence => {
      map.set(friendPresence.userId, friendPresence);
    });
    return map;
  }, [presence.friendsPresence]);

  // Get presence data for this user
  const userPresence = friendPresenceMap.get(userId);
  const isOnline = userPresence?.status === 'online';
  const activityStatus = userPresence?.activityStatus || UserActivityStatus.AWAY;
  const lastActiveAt = userPresence?.lastActiveAt;

  // Don't show indicator if user is offline and showOffline is false
  if (!isOnline && !showOffline) {
    return null;
  }

  // Size classes
  const sizeClasses = {
    sm: 'h-2.5 w-2.5',
    md: 'h-3 w-3',
    lg: 'h-3.5 w-3.5'
  };

  const title = isOnline
    ? `${getActivityStatusText(activityStatus)}${lastActiveAt ? ' • ' + formatLastActive(lastActiveAt) : ''}`
    : `Offline${lastActiveAt ? ' • Last seen ' + formatLastActive(lastActiveAt) : ''}`;

  return (
    <div
      className={cn(
        'absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-background shadow-sm',
        sizeClasses[size],
        isOnline ? getActivityStatusColor(activityStatus) : 'bg-gray-400',
        className
      )}
      title={title}
    />
  );
}
