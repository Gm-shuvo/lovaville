'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { UserActivityStatus, useSocket } from '@/hooks/useSocket';
import { useAuthStore } from '@/store/authStore';
import {
    Activity,
    Eye,
    Monitor,
    RefreshCw,
    Users,
    Wifi,
    WifiOff
} from 'lucide-react';
import React, { useState } from 'react';

/**
 * Real-time Presence Monitoring Test Page
 *
 * This comprehensive test page monitors and displays:
 * - User's own activity state and presence
 * - Friends' real-time presence changes
 * - Socket connection status
 * - Activity tracking metrics
 * - Browser event detection
 */
export default function PresenceMonitoringPage() {
  const { getUserId } = useAuthStore();
  const userId = getUserId();
  const {
    socket,
    status,
    presence,
    activityState,

    connect,
    disconnect,
    updateActivityStatus,
    getMyPresence,
    getFriendsPresence,
    getOnlineUsers
  } = useSocket();

  const [autoRefresh, setAutoRefresh] = useState(true);

  // Server automatically pushes data on connection - no manual requests needed
  React.useEffect(() => {
    if (status.connected) {
      console.log('🔄 PresenceMonitoringPage: Socket connected - waiting for server-push updates');
      // Server automatically sends:
      // - my_presence event with current user's presence
      // - friends_presence event with current friends' presence
      // - online_users event with current online users
      // No manual requests needed - fully push-based architecture
    }
  }, [status.connected]);

  // OPTIMIZATION: Removed auto-refresh interval
  // In a properly designed socket system, all updates should come via server push
  // Manual refresh should only be for debugging/testing purposes

  // Helper functions
  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'online': return 'bg-success';
      case 'offline': return 'bg-muted-foreground';
      default: return 'bg-warning';
    }
  };

  const getActivityStatusColor = (activityStatus: UserActivityStatus): string => {
    switch (activityStatus) {
      case UserActivityStatus.ACTIVE: return 'bg-success';
      case UserActivityStatus.IDLE: return 'bg-warning';
      case UserActivityStatus.TYPING: return 'bg-info';
      case UserActivityStatus.AWAY: return 'bg-warning';
      default: return 'bg-muted-foreground';
    }
  };

  const formatDuration = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
    return `${seconds}s`;
  };

  const getTimeAgo = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    return formatDuration(diffMs) + ' ago';
  };

  const refreshData = () => {
    // DEBUGGING ONLY: Manual refresh for testing purposes
    console.log('🔄 MANUAL DEBUG REFRESH - this should be rare in production');
    if (socket?.connected) {
      getMyPresence();
      getFriendsPresence();
      getOnlineUsers(); // Triggers backend debug logs for troubleshooting
      updateActivityStatus(UserActivityStatus.ACTIVE);
    } else {
      console.warn('🔌 Cannot refresh - socket not connected');
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Presence Monitoring Test</h1>
          <p className="text-muted-foreground">
            Real-time testing interface for socket presence and activity tracking
          </p>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Switch
              checked={autoRefresh}
              onCheckedChange={setAutoRefresh}
              id="auto-refresh"
            />
            <label htmlFor="auto-refresh" className="text-sm">Auto Refresh</label>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={refreshData}
            disabled={!socket?.connected}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">

        {/* Socket Connection Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              {status.connected ? <Wifi className="h-5 w-5 mr-2 text-success" /> : <WifiOff className="h-5 w-5 mr-2 text-error" />}
              Socket Connection
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span>Status:</span>
              <Badge variant={status.connected ? "default" : "destructive"}>
                {status.connected ? 'Connected' : status.connecting ? 'Connecting...' : 'Disconnected'}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span>User ID:</span>
              <span className="text-sm font-mono">{userId || 'Not logged in'}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>User email:</span>
              <span className="text-sm font-mono">{presence.myPresence?.email || 'Not logged in'}</span>
            </div>

            <div className="flex items-center justify-between">
              <span>Socket ID:</span>
              <span className="text-sm font-mono">{socket?.id || 'N/A'}</span>
            </div>

            <div className="flex items-center justify-between">
              <span>Reconnect Attempts:</span>
              <Badge variant="secondary">{status.reconnectAttempts}</Badge>
            </div>

            {status.error && (
              <div className="text-sm text-red-500 mt-2">
                Error: {status.error}
              </div>
            )}

            <div className="flex space-x-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={connect}
                disabled={status.connected || status.connecting}
              >
                Connect
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={disconnect}
                disabled={!status.connected}
              >
                Disconnect
              </Button>
            </div>
          </CardContent>
        </Card>



        {/* User Activity Tracking */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Activity className="h-5 w-5 mr-2" />
              Activity Tracking
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span>Current Status:</span>
              <Badge className={getActivityStatusColor(activityState?.isActive ? UserActivityStatus.ACTIVE : activityState?.isIdle ? UserActivityStatus.IDLE : UserActivityStatus.AWAY)}>
                {activityState?.isActive ? 'Active' : activityState?.isIdle ? 'Idle' : 'Away'}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span>Tab Visible:</span>
              <Badge variant={activityState?.isTabVisible ? "default" : "secondary"}>
                {activityState?.isTabVisible ? 'Yes' : 'No'}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span>Last Activity:</span>
              <span className="text-sm">
                {activityState?.lastActivity ? getTimeAgo(activityState.lastActivity) : 'Never'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span>Inactivity Duration:</span>
              <span className="text-sm">{formatDuration(activityState?.inactivityDuration || 0)}</span>
            </div>

            {/* Activity Progress Bars */}
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Idle Timeout (2min)</span>
                  <span>{Math.min(100, ((activityState?.inactivityDuration || 0) / (2 * 60 * 1000)) * 100).toFixed(0)}%</span>
                </div>
                <Progress
                  value={Math.min(100, ((activityState?.inactivityDuration || 0) / (2 * 60 * 1000)) * 100)}
                  className="h-2"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span>Away Timeout (10min)</span>
                  <span>{Math.min(100, ((activityState?.inactivityDuration || 0) / (10 * 60 * 1000)) * 100).toFixed(0)}%</span>
                </div>
                <Progress
                  value={Math.min(100, ((activityState?.inactivityDuration || 0) / (10 * 60 * 1000)) * 100)}
                  className="h-2"
                />
              </div>
            </div>

                        <Button
              variant="outline"
              size="sm"
              onClick={activityState?.forceActivity}
              className="w-full"
            >
              <Activity className="h-4 w-4 mr-2" />
              Force Activity
            </Button>
          </CardContent>
        </Card>

        {/* My Presence */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Monitor className="h-5 w-5 mr-2" />
              My Presence
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {presence.myPresence ? (
              <>
                <div className="flex items-center justify-between">
                  <span>Status:</span>
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${getStatusColor(presence.myPresence.status)}`} />
                    <Badge>{presence.myPresence.status}</Badge>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span>Activity:</span>
                  <Badge className={getActivityStatusColor(presence.myPresence.activityStatus)}>
                    {presence.myPresence.activityStatus}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span>Email:</span>
                  <span className="text-sm">{presence.myPresence.email}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span>Last Active:</span>
                  <span className="text-sm">
                    {getTimeAgo(new Date(presence.myPresence.lastActiveAt))}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-center text-muted-foreground">
                <Eye className="h-8 w-8 mx-auto mb-2" />
                <p>No presence data available</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Online Users */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="h-5 w-5 mr-2" />
              Online Users ({presence.onlineUsers.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {presence.onlineUsers.length > 0 ? (
              <div className="space-y-3">
                {presence.onlineUsers.slice(0, 5).map((user) => (
                  <div key={user.userId} className="flex items-center justify-between p-2 border rounded">
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${getStatusColor(user.status)}`} />
                      <span className="text-sm font-medium">{user.email}</span>
                    </div>
                    <Badge
                      variant="outline"
                      className={getActivityStatusColor(user.activityStatus)}
                    >
                      {user.activityStatus}
                    </Badge>
                  </div>
                ))}
                {presence.onlineUsers.length > 5 && (
                  <div className="text-center text-sm text-muted-foreground">
                    +{presence.onlineUsers.length - 5} more users
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center text-muted-foreground">
                <Users className="h-8 w-8 mx-auto mb-2" />
                <p>No online users</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Friends Presence */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Users className="h-5 w-5 mr-2" />
              Friends Presence
            </CardTitle>
          </CardHeader>
          <CardContent>
            {presence.friendsPresence.length > 0 ? (
              <div className="space-y-3">
                {presence.friendsPresence.map((friend) => (
                  <div key={friend.userId} className="flex items-center justify-between p-2 border rounded">
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${getStatusColor(friend.status)}`} />
                      <span className="text-sm font-medium">{friend.email}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge
                        variant="outline"
                        className={getActivityStatusColor(friend.activityStatus)}
                      >
                        {friend.activityStatus}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {getTimeAgo(new Date(friend.lastActiveAt))}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-muted-foreground">
                <Users className="h-8 w-8 mx-auto mb-2" />
                <p>No friends online</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Debug Information */}
      <Card>
        <CardHeader>
          <CardTitle>Debug Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">Activity Config:</h4>
              <pre className="text-xs bg-muted p-2 rounded overflow-auto">
                {JSON.stringify(activityState?.config, null, 2)}
              </pre>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Socket Status:</h4>
              <pre className="text-xs bg-muted p-2 rounded overflow-auto">
                {JSON.stringify(status, null, 2)}
              </pre>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
