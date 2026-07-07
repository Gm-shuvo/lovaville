'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { UserActivityStatus, useSocket } from '@/hooks/useSocket';
import { useEffect, useState } from 'react';

// ============================================================================
// TYPES
// ============================================================================

interface ServerStatusData {
  timestamp: string;
  uptime: number;
  connectedClients: number;
  serverName?: string;
  totalSocketConnections?: number;
  uniqueOnlineUsers?: number;
  totalOnlineUsers?: number;
  authenticatedConnections?: number;
  authenticatedUsers?: number;
  totalActiveConnections?: number;
  version?: string;
  environment?: string;
  memory?: {
    used: number;
    total: number;
  };
}

/**
 * Enhanced Socket Tester Component - Step 11 Implementation
 *
 * This component provides a comprehensive UI to test advanced socket functionality:
 * - Connection status display
 * - Basic message testing (hello, ping, server status)
 * - Advanced presence tracking features
 * - Activity status management
 * - Friends presence queries
 * - Online status visibility controls
 * - Manual connect/disconnect
 */
export function SocketTester() {
  const { socket, status, presence, emit, connect, disconnect, updateActivityStatus, getMyPresence, getFriendsPresence, getOnlineUsers, updateOnlineStatusVisibility } = useSocket();
  const [testMessage, setTestMessage] = useState('Hello from frontend!');
  const [testName, setTestName] = useState('Test User');
  const [selectedActivityStatus, setSelectedActivityStatus] = useState<UserActivityStatus>(UserActivityStatus.ACTIVE);
  const [onlineStatusVisible, setOnlineStatusVisible] = useState(true);
  const [serverStatus, setServerStatus] = useState<ServerStatusData | null>(null);

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================

  const handleSendHello = () => {
    emit('hello', {
      message: testMessage,
      name: testName,
    });
  };

  const handleGetServerStatus = () => {
    emit('get_server_status');
  };

  const handleUpdateActivityStatus = () => {
    updateActivityStatus(selectedActivityStatus);
  };

  const handleGetMyPresence = () => {
    getMyPresence();
  };

  const handleGetFriendsPresence = () => {
    getFriendsPresence();
  };

  const handleGetOnlineUsers = () => {
    getOnlineUsers();
  };

  const handleUpdateOnlineStatusVisibility = (visible: boolean) => {
    setOnlineStatusVisible(visible);
    updateOnlineStatusVisibility(visible);
  };

  // Listen for server status responses
  useEffect(() => {
    if (!socket) return;

    const handleServerStatusResponse = (data: ServerStatusData) => {
      setServerStatus(data);
    };

    socket.on('server_status', handleServerStatusResponse);

    return () => {
      socket.off('server_status', handleServerStatusResponse);
    };
  }, [socket]);

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const getStatusBadge = () => {
    if (status.connected) {
      return <Badge variant="secondary" className="bg-success/20 text-success">Connected</Badge>;
    }
    if (status.connecting) {
      return <Badge variant="secondary" className="bg-warning/20 text-warning">Connecting...</Badge>;
    }
    if (status.error) {
      return <Badge variant="destructive">Error</Badge>;
    }
    return <Badge variant="outline">Disconnected</Badge>;
  };

  const getActivityStatusBadge = (activityStatus: UserActivityStatus) => {
    const colors = {
      [UserActivityStatus.ACTIVE]: 'bg-success/20 text-success',
      [UserActivityStatus.IDLE]: 'bg-warning/20 text-warning',
      [UserActivityStatus.TYPING]: 'bg-info/20 text-info',
      [UserActivityStatus.AWAY]: 'bg-muted/50 text-muted-foreground',
    };

    return (
      <Badge variant="secondary" className={colors[activityStatus]}>
        {activityStatus}
      </Badge>
    );
  };

  const formatLastActive = (lastActiveAt: string) => {
    const date = new Date(lastActiveAt);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    return `${Math.floor(diffInSeconds / 86400)}d ago`;
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto p-6">
      {/* Connection Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Socket Connection Tester
            {getStatusBadge()}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Connection Status */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <Label className="text-muted-foreground">Socket ID:</Label>
              <p className="font-mono">{socket?.id || 'Not connected'}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Status:</Label>
              <p>{status.connected ? 'Connected' : status.connecting ? 'Connecting' : 'Disconnected'}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Reconnect Attempts:</Label>
              <p>{status.reconnectAttempts}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Transport:</Label>
              <p className="font-mono">{socket?.io?.engine?.transport?.name || 'N/A'}</p>
            </div>
          </div>

          {status.error && (
            <div className="p-4 bg-error/10 border border-error/20 rounded-md">
              <Label className="text-error font-medium">Error:</Label>
              <p className="text-error/80 text-sm mt-1">{status.error}</p>
            </div>
          )}

          {/* Server Status Display */}
          {serverStatus && (
            <div className="mt-4 p-4 bg-muted/50 border rounded-lg">
              <h4 className="font-medium mb-2">📊 Server Status</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">Server:</span>
                  <p className="font-mono text-xs">{serverStatus.serverName}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Uptime:</span>
                  <p>{Math.floor(serverStatus.uptime / 60)}m {Math.floor(serverStatus.uptime % 60)}s</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Socket Connections:</span>
                  <p className="font-mono">{serverStatus.totalSocketConnections || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Unique Users:</span>
                  <p className="font-mono">{serverStatus.uniqueOnlineUsers || serverStatus.totalOnlineUsers || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Authenticated:</span>
                  <p className="font-mono">{serverStatus.authenticatedConnections || serverStatus.authenticatedUsers || 'N/A'}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Active Connections:</span>
                  <p className="font-mono">{serverStatus.totalActiveConnections || 'N/A'}</p>
                </div>
              </div>

              {/* Explanation for when socket connections > unique users */}
              {(serverStatus.totalSocketConnections && (serverStatus.totalSocketConnections > (serverStatus.uniqueOnlineUsers || serverStatus.totalOnlineUsers || 0))) && (
                <div className="mt-3 p-3 bg-info/10 border border-info/20 rounded text-sm">
                  <div className="flex items-start gap-2">
                    <span className="text-info">💡</span>
                    <div>
                      <strong className="text-info">Multiple Connections Detected</strong>
                      <p className="text-info/80 mt-1">
                        You have <strong>{serverStatus.totalSocketConnections} socket connections</strong> but only{' '}
                        <strong>{serverStatus.uniqueOnlineUsers || serverStatus.totalOnlineUsers} unique users</strong>.
                      </p>
                      <p className="text-info text-xs mt-2">
                        <strong>Common causes:</strong> Multiple browser tabs, development hot reload, or connection retries.
                        The presence system correctly shows only unique users.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Show if connections match users (ideal case) */}
              {(serverStatus.totalSocketConnections && serverStatus.totalSocketConnections === (serverStatus.uniqueOnlineUsers || serverStatus.totalOnlineUsers) && serverStatus.totalSocketConnections > 0) && (
                <div className="mt-3 p-3 bg-success/10 border border-success/20 rounded text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-success">✅</span>
                    <span className="text-success">
                      <strong>Optimal Connection State:</strong> One connection per user
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Connection Controls */}
          <div className="flex gap-2">
            <Button
              onClick={connect}
              disabled={status.connected || status.connecting}
              variant="outline"
            >
              Connect
            </Button>
            <Button
              onClick={disconnect}
              disabled={!status.connected}
              variant="outline"
            >
              Disconnect
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* My Presence Card */}
      {presence.myPresence && (
        <Card>
          <CardHeader>
            <CardTitle>My Presence</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <Label className="text-muted-foreground">Status:</Label>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={presence.myPresence.status === 'online' ? 'secondary' : 'outline'}>
                    {presence.myPresence.status}
                  </Badge>
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground">Activity:</Label>
                <div className="flex items-center gap-2 mt-1">
                  {getActivityStatusBadge(presence.myPresence.activityStatus)}
                </div>
              </div>
              <div>
                <Label className="text-muted-foreground">Last Active:</Label>
                <p>{formatLastActive(presence.myPresence.lastActiveAt)}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Online Status Visible:</Label>
                <p>{presence.myPresence.showOnlineStatus ? 'Yes' : 'No'}</p>
              </div>
            </div>

            {/* Presence Controls */}
            <div className="space-y-4">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Label htmlFor="activity-status">Activity Status:</Label>
                  <Select value={selectedActivityStatus} onValueChange={(value) => setSelectedActivityStatus(value as UserActivityStatus)}>
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.values(UserActivityStatus).map((status) => (
                        <SelectItem key={status} value={status}>
                          {status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button onClick={handleUpdateActivityStatus} size="sm" disabled={!status.connected}>
                    Update
                  </Button>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Label htmlFor="online-visibility">Show Online Status:</Label>
                <Switch
                  id="online-visibility"
                  checked={onlineStatusVisible}
                  onCheckedChange={handleUpdateOnlineStatusVisibility}
                  disabled={!status.connected}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Basic Socket Testing */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Socket Events</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Hello Message Test */}
          <div className="space-y-2">
            <Label>Hello Message Test</Label>
            <div className="flex gap-2">
              <Input
                placeholder="Your name"
                value={testName}
                onChange={(e) => setTestName(e.target.value)}
                className="flex-1"
              />
              <Input
                placeholder="Test message"
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                className="flex-1"
              />
              <Button
                onClick={handleSendHello}
                disabled={!status.connected}
                variant="secondary"
              >
                Send Hello
              </Button>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2 flex-wrap">

            <Button
              onClick={handleGetServerStatus}
              disabled={!status.connected}
              size="sm"
              variant="secondary"
            >
              Get Server Status
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Presence Testing */}
      <Card>
        <CardHeader>
          <CardTitle>Presence Testing</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Button
              onClick={handleGetMyPresence}
              disabled={!status.connected}
              size="sm"
              variant="secondary"
            >
              Get My Presence
            </Button>
            <Button
              onClick={handleGetFriendsPresence}
              disabled={!status.connected}
              size="sm"
              variant="secondary"
            >
              Get Friends Presence
            </Button>
            <Button
              onClick={handleGetOnlineUsers}
              disabled={!status.connected}
              size="sm"
              variant="secondary"
            >
              Get Online Users
            </Button>
          </div>

          {/* Friends Presence Display */}
          {presence.friendsPresence.length > 0 && (
            <div className="space-y-2">
              <Label>Friends Presence ({presence.friendsPresence.length})</Label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {presence.friendsPresence.map((friend) => (
                  <div key={friend.userId} className="flex items-center justify-between p-2 border rounded">
                    <div>
                      <p className="font-medium">{friend.email}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatLastActive(friend.lastActiveAt)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant={friend.status === 'online' ? 'secondary' : 'outline'}>
                        {friend.status}
                      </Badge>
                      {getActivityStatusBadge(friend.activityStatus)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Online Users Display */}
          {presence.onlineUsers.length > 0 && (
            <div className="space-y-2">
              <Label>Online Users ({presence.onlineUsers.length})</Label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {presence.onlineUsers.map((user) => (
                  <div key={user.userId} className="flex items-center justify-between p-2 border rounded">
                    <div>
                      <p className="font-medium">{user.email}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatLastActive(user.lastActiveAt)}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Badge variant="secondary">online</Badge>
                      {getActivityStatusBadge(user.activityStatus)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Separator />

      {/* Instructions */}
      <div className="text-sm text-muted-foreground space-y-2">
        <p><strong>Advanced Presence Testing Instructions:</strong></p>
        <ul className="list-disc list-inside space-y-1">
          <li>Socket now requires JWT authentication to connect</li>
          <li>Make sure you&apos;re logged in before testing</li>
          <li>Open browser console to see authentication and presence events</li>
          <li>Test activity status updates and see them reflected in real-time</li>
          <li>Toggle online status visibility to control privacy</li>
          <li>Use &quot;Get Friends Presence&quot; to see friends&apos; online status (empty if no friends)</li>
          <li>Use &quot;Get Online Users&quot; to see all currently online users</li>
          <li>Try connecting/disconnecting to test presence state management</li>
          <li>Open multiple tabs to test presence broadcasting</li>
          <li>Check network tab to see WebSocket/polling transport</li>
        </ul>
      </div>
    </div>
  );
}
