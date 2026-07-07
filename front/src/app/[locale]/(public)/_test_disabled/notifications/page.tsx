'use client';

import { NotificationBell, NotificationList } from '@/components/notifications';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  CreateNotificationPayload,
  CreateNotificationToUserPayload,
  NotificationType,
  UserForTesting,
  useCreateNotification,
  useCreateNotificationToUser,
  useNotificationStats,
  useUsersForTesting,
} from '@/hooks/api/useNotificationApi';
import { useAuthStore } from '@/store/authStore';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle,
  Info,
  Loader2,
  Send,
  TestTube,
  Users,
} from 'lucide-react';
import React, { useState } from 'react';
import { toast } from 'sonner';

const NOTIFICATION_TYPE_OPTIONS = [
  {
    value: NotificationType.FRIEND_REQUEST_RECEIVED,
    label: '👋 Friend Request Received',
    description: 'Someone sent you a friend request',
  },
  {
    value: NotificationType.FRIEND_REQUEST_ACCEPTED,
    label: '✅ Friend Request Accepted',
    description: 'Someone accepted your friend request',
  },
  {
    value: NotificationType.FRIEND_REQUEST_DECLINED,
    label: '❌ Friend Request Declined',
    description: 'Someone declined your friend request',
  },
  {
    value: NotificationType.NEW_FOLLOWER,
    label: '👥 New Follower',
    description: 'Someone started following you',
  },
  {
    value: NotificationType.PROFILE_VIEWED,
    label: '👀 Profile Viewed',
    description: 'Someone viewed your profile',
  },
  {
    value: NotificationType.SYSTEM_ANNOUNCEMENT,
    label: '📢 System Announcement',
    description: 'Important system update or announcement',
  },
  {
    value: NotificationType.SECURITY_ALERT,
    label: '🔒 Security Alert',
    description: 'Security-related notification',
  },
];

const PRESET_NOTIFICATIONS = [
  {
    title: 'Welcome to Lovaville!',
    message:
      'Thanks for joining our community. Start by adding some friends and exploring profiles.',
    type: NotificationType.SYSTEM_ANNOUNCEMENT,
  },
  {
    title: 'New friend request',
    message: 'John Doe wants to connect with you. Check out their profile!',
    type: NotificationType.FRIEND_REQUEST_RECEIVED,
  },
  {
    title: 'Profile view',
    message:
      'Sarah Johnson viewed your profile. Maybe you should check theirs out too!',
    type: NotificationType.PROFILE_VIEWED,
  },
  {
    title: 'Security Alert',
    message:
      "New login detected from a different device. If this wasn't you, please secure your account.",
    type: NotificationType.SECURITY_ALERT,
  },
];

export default function NotificationTestPage() {
  const { getUserId, getUserRoles, accessToken } = useAuthStore();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  // Get user info from token
  const userId = getUserId();
  const userRoles = getUserRoles();
  console.log('userRoles', userRoles);

  // Decode email from token if available (fallback approach)
  const userEmail = React.useMemo(() => {
    if (!accessToken) return null;
    try {
      const payload = JSON.parse(atob(accessToken.split('.')[1]));
      return payload.email || payload.username || 'Unknown User';
    } catch {
      return 'Unknown User';
    }
  }, [accessToken]);

  const [selectedUser, setSelectedUser] = useState<UserForTesting | null>(null);
  const [notificationForm, setNotificationForm] =
    useState<CreateNotificationPayload>({
      type: NotificationType.SYSTEM_ANNOUNCEMENT,
      title: '',
      message: '',
      data: {},
    });

  // Queries and mutations
  const createNotificationMutation = useCreateNotification();
  const createNotificationToUserMutation = useCreateNotificationToUser();
  const { data: stats, refetch: refetchStats } = useNotificationStats();
  const { data: users = [], isLoading: isLoadingUsers } = useUsersForTesting();

  // Handlers
  const handleFormChange = (
    field: keyof CreateNotificationPayload,
    value: string,
  ) => {
    setNotificationForm(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSendNotification = async () => {
    if (!selectedUser) {
      toast.error('Please select a user to send notification to');
      return;
    }

    if (!notificationForm.title.trim() || !notificationForm.message.trim()) {
      toast.error('Please fill in title and message');
      return;
    }

    try {
      if (selectedUser.isCurrentUser) {
        // Send to self using regular endpoint
        await createNotificationMutation.mutateAsync(notificationForm);
      } else {
        // Send to other user using admin endpoint
        const payload: CreateNotificationToUserPayload = {
          targetUserId: selectedUser.id,
          ...notificationForm,
        };
        await createNotificationToUserMutation.mutateAsync(payload);
      }

      toast.success('✅ Notification sent successfully!');

      // Clear form
      setNotificationForm({
        type: NotificationType.SYSTEM_ANNOUNCEMENT,
        title: '',
        message: '',
        data: {},
      });
      setSelectedUser(null);

      // Refresh stats
      refetchStats();
    } catch (error) {
      console.error('Failed to send notification:', error);
      toast.error('Failed to send notification');
    }
  };

  const handleSendToSelf = () => {
    const currentUser = users.find(u => u.isCurrentUser);
    if (!currentUser) {
      toast.error('Could not find current user');
      return;
    }
    setSelectedUser(currentUser);
    handleSendNotification();
  };

  const handleUsePreset = (preset: (typeof PRESET_NOTIFICATIONS)[0]) => {
    setNotificationForm({
      type: preset.type,
      title: preset.title,
      message: preset.message,
      data: {},
    });
  };

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case NotificationType.FRIEND_REQUEST_RECEIVED:
      case NotificationType.FRIEND_REQUEST_ACCEPTED:
      case NotificationType.NEW_FOLLOWER:
        return <Users className='h-4 w-4' />;
      case NotificationType.SECURITY_ALERT:
        return <AlertTriangle className='h-4 w-4' />;
      case NotificationType.SYSTEM_ANNOUNCEMENT:
        return <Info className='h-4 w-4' />;
      default:
        return <Bell className='h-4 w-4' />;
    }
  };

  return (
    <div className='container mx-auto p-6 space-y-6'>
      {/* Header */}
      <div className='flex items-center justify-between'>
        <div className='flex items-center gap-3'>
          <TestTube className='h-8 w-8 text-info' />
          <div>
            <h1 className='text-3xl font-bold'>Notification Testing Center</h1>
            <p className='text-muted-foreground'>
              Test notification functionality and send notifications to users
            </p>
          </div>
        </div>

        <div className='flex items-center gap-4'>
          <NotificationBell />
          {isAuthenticated && userEmail && (
            <div className='text-sm text-muted-foreground'>
              Logged in as: <span className='font-medium'>{userEmail}</span>
            </div>
          )}
        </div>
      </div>

      <Tabs defaultValue='send' className='space-y-6'>
        <TabsList className='grid w-full grid-cols-4'>
          <TabsTrigger value='send' className='flex items-center gap-2'>
            <Send className='h-4 w-4' />
            Send Notifications
          </TabsTrigger>
          <TabsTrigger value='view' className='flex items-center gap-2'>
            <Bell className='h-4 w-4' />
            My Notifications
          </TabsTrigger>
          <TabsTrigger value='stats' className='flex items-center gap-2'>
            <BarChart3 className='h-4 w-4' />
            Statistics
          </TabsTrigger>
          <TabsTrigger value='help' className='flex items-center gap-2'>
            <Info className='h-4 w-4' />
            Help
          </TabsTrigger>
        </TabsList>

        {/* Send Notifications Tab */}
        <TabsContent value='send' className='space-y-6'>
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
            {/* Send Custom Notification */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <Send className='h-5 w-5' />
                  Send Custom Notification
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-4'>
                <div>
                  <Label htmlFor='targetUser'>Select User</Label>
                  <Select
                    value={selectedUser?.id || ''}
                    onValueChange={value => {
                      const user = users.find(u => u.id === value);
                      setSelectedUser(user || null);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder={
                          isLoadingUsers
                            ? 'Loading users...'
                            : 'Select a user to notify'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {users.map(user => (
                        <SelectItem key={user.id} value={user.id}>
                          <div className='flex items-center gap-2'>
                            <div className='flex flex-col'>
                              <span className='font-medium'>{user.name}</span>
                              <span className='text-xs text-muted-foreground'>
                                {user.email}
                              </span>
                            </div>
                            {user.isCurrentUser && (
                              <Badge variant='outline' className='text-xs'>
                                You
                              </Badge>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedUser && (
                    <p className='text-xs text-muted-foreground mt-1'>
                      Selected: {selectedUser.name} ({selectedUser.email})
                    </p>
                  )}
                </div>

                <div>
                  <Label htmlFor='notificationType'>Notification Type</Label>
                  <Select
                    value={notificationForm.type}
                    onValueChange={value =>
                      handleFormChange('type', value as NotificationType)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {NOTIFICATION_TYPE_OPTIONS.map(option => (
                        <SelectItem key={option.value} value={option.value}>
                          <div className='flex items-center gap-2'>
                            {getTypeIcon(option.value)}
                            <div>
                              <div>{option.label}</div>
                              <div className='text-xs text-muted-foreground'>
                                {option.description}
                              </div>
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor='title'>Title</Label>
                  <Input
                    id='title'
                    placeholder='Notification title'
                    value={notificationForm.title}
                    onChange={e => handleFormChange('title', e.target.value)}
                  />
                </div>

                <div>
                  <Label htmlFor='message'>Message</Label>
                  <Textarea
                    id='message'
                    placeholder='Notification message content...'
                    value={notificationForm.message}
                    onChange={e => handleFormChange('message', e.target.value)}
                    rows={3}
                  />
                </div>

                <div className='flex gap-2'>
                  <Button
                    onClick={handleSendNotification}
                    disabled={
                      createNotificationMutation.isPending ||
                      createNotificationToUserMutation.isPending
                    }
                    className='flex-1'
                  >
                    {createNotificationMutation.isPending ||
                    createNotificationToUserMutation.isPending ? (
                      <Loader2 className='h-4 w-4 animate-spin mr-2' />
                    ) : (
                      <Send className='h-4 w-4 mr-2' />
                    )}
                    Send Notification
                  </Button>

                  <Button
                    onClick={handleSendToSelf}
                    variant='outline'
                    disabled={
                      createNotificationMutation.isPending ||
                      createNotificationToUserMutation.isPending
                    }
                  >
                    Send to Self
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Preset Notifications */}
            <Card>
              <CardHeader>
                <CardTitle className='flex items-center gap-2'>
                  <TestTube className='h-5 w-5' />
                  Quick Test Presets
                </CardTitle>
              </CardHeader>
              <CardContent className='space-y-3'>
                {PRESET_NOTIFICATIONS.map((preset, index) => (
                  <div key={index} className='border rounded-lg p-3'>
                    <div className='flex items-start justify-between'>
                      <div className='flex-1'>
                        <div className='flex items-center gap-2 mb-1'>
                          {getTypeIcon(preset.type)}
                          <h4 className='font-medium text-sm'>
                            {preset.title}
                          </h4>
                        </div>
                        <p className='text-xs text-muted-foreground mb-2'>
                          {preset.message}
                        </p>
                        <Badge variant='outline' className='text-xs'>
                          {
                            NOTIFICATION_TYPE_OPTIONS.find(
                              opt => opt.value === preset.type,
                            )?.label
                          }
                        </Badge>
                      </div>
                      <Button
                        size='sm'
                        variant='ghost'
                        onClick={() => handleUsePreset(preset)}
                      >
                        Use
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* View Notifications Tab */}
        <TabsContent value='view'>
          <NotificationList
            showFilters={true}
            maxHeight='600px'
            onNotificationClick={notification => {
              toast.info(`Clicked notification: ${notification.title}`);
            }}
          />
        </TabsContent>

        {/* Statistics Tab */}
        <TabsContent value='stats'>
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6'>
            <Card>
              <CardContent className='pt-6'>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='text-sm text-muted-foreground'>Total</p>
                    <p className='text-2xl font-bold'>
                      {stats?.totalNotifications || 0}
                    </p>
                  </div>
                  <Bell className='h-8 w-8 text-info' />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className='pt-6'>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='text-sm text-muted-foreground'>Unread</p>
                    <p className='text-2xl font-bold text-error'>
                      {stats?.unreadCount || 0}
                    </p>
                  </div>
                  <AlertCircle className='h-8 w-8 text-error' />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className='pt-6'>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='text-sm text-muted-foreground'>Read</p>
                    <p className='text-2xl font-bold text-success'>
                      {stats?.readCount || 0}
                    </p>
                  </div>
                  <CheckCircle className='h-8 w-8 text-success' />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className='pt-6'>
                <div className='flex items-center justify-between'>
                  <div>
                    <p className='text-sm text-muted-foreground'>Types</p>
                    <p className='text-2xl font-bold'>
                      {stats?.notificationsByType
                        ? Object.keys(stats.notificationsByType).length
                        : 0}
                    </p>
                  </div>
                  <BarChart3 className='h-8 w-8 text-primary' />
                </div>
              </CardContent>
            </Card>
          </div>

          {stats?.notificationsByType && (
            <Card>
              <CardHeader>
                <CardTitle>Notifications by Type</CardTitle>
              </CardHeader>
              <CardContent>
                <div className='space-y-3'>
                  {Object.entries(stats.notificationsByType).map(
                    ([type, count]) => {
                      const typeOption = NOTIFICATION_TYPE_OPTIONS.find(
                        opt => opt.value === type,
                      );
                      return (
                        <div
                          key={type}
                          className='flex items-center justify-between py-2'
                        >
                          <div className='flex items-center gap-2'>
                            {getTypeIcon(type as NotificationType)}
                            <span className='font-medium'>
                              {typeOption?.label || type}
                            </span>
                          </div>
                          <Badge variant='secondary'>{count}</Badge>
                        </div>
                      );
                    },
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Help Tab */}
        <TabsContent value='help'>
          <Card>
            <CardHeader>
              <CardTitle>How to Test Notifications</CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div>
                <h3 className='font-semibold mb-2'>📝 Testing Steps:</h3>
                <ol className='list-decimal list-inside space-y-2 text-sm'>
                  <li>
                    <strong>Select Users:</strong> Choose from the user dropdown
                    - includes yourself and test users.
                  </li>
                  <li>
                    <strong>Send Test Notifications:</strong> &quot;Use the Send
                    Custom Notification form or preset options.&quot;
                  </li>
                  <li>
                    <strong>Check Real-time Updates:</strong> The notification
                    bell should update immediately after sending.
                  </li>
                  <li>
                    <strong>Test Different Types:</strong> Try all notification
                    types to see different icons and behaviors.
                  </li>
                  <li>
                    <strong>Test Bulk Operations:</strong> Use the notification
                    list to test bulk mark as read/delete.
                  </li>
                </ol>
              </div>

              <Separator />

              <div>
                <h3 className='font-semibold mb-2'>
                  🔗 API Endpoints Available:
                </h3>
                <div className='bg-muted p-3 rounded-lg text-sm font-mono space-y-1'>
                  <div>GET /notifications - List notifications</div>
                  <div>GET /notifications/unread-count - Get unread count</div>
                  <div>GET /notifications/stats - Get statistics</div>
                  <div>
                    GET /notifications/users/for-testing - Get users for testing
                  </div>
                  <div>POST /notifications - Create notification (self)</div>
                  <div>
                    POST /notifications/admin/send-to-user - Send to any user
                  </div>
                  <div>PATCH /notifications/:id/read - Mark as read</div>
                  <div>
                    PATCH /notifications/mark-all-read - Mark all as read
                  </div>
                  <div>DELETE /notifications/:id - Delete notification</div>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className='font-semibold mb-2'>⚡ Real-time Features:</h3>
                <ul className='list-disc list-inside space-y-1 text-sm'>
                  <li>
                    Socket.IO integration for real-time notifications (coming in
                    Phase 5)
                  </li>
                  <li>
                    Automatic UI updates when notifications are created/read
                  </li>
                  <li>Real-time unread count updates</li>
                  <li>Presence-aware notification delivery</li>
                </ul>
              </div>

              <div className='p-4 bg-info/10 rounded-lg border border-info/20'>
                <div className='flex items-start gap-2'>
                  <Info className='h-5 w-5 text-info mt-0.5' />
                  <div>
                    <h4 className='font-medium text-info'>Your User ID</h4>
                    <p className='text-sm text-info/80 font-mono mt-1'>
                      {userId || 'Please log in to see your user ID'}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
