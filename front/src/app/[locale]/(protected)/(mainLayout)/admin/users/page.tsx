'use client';

import { AdminDeleteUserDialog } from '@/components/delete/AdminDeleteUserDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { VerifiedBadge } from '@/components/ui/verified-badge';
import { useAdminUserList, useApproveUser, usePendingUsersCount, useRejectUser, useUpdateIdentityVerification } from '@/hooks/api/useAdminApi';
import { LogCategory, logger } from '@/lib/logger';
import { UserStatus } from '@app/common/enums/user-status.enum';
import { BadgeCheck, CheckCircle, Clock, ShieldOff, UserX, Users, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';

/**
 * Admin User Management Page
 *
 * This page allows admins to:
 * - View all users with filtering by status
 * - Approve pending users
 * - Block/reject users
 * - View user details and profile completion
 */
export default function AdminUsersPage() {
  const [statusFilter, setStatusFilter] = useState<UserStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectDialog, setShowRejectDialog] = useState(false);

  // API hooks
  const { data: pendingCount } = usePendingUsersCount();
  const { data: users, isLoading, refetch } = useAdminUserList({
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    search: searchQuery || undefined,
    limit: 50,
  });

  const approveUserMutation = useApproveUser();
  const rejectUserMutation = useRejectUser();
  const verifyIdentityMutation = useUpdateIdentityVerification();

  const handleApproveUser = async (userId: string) => {
    try {
      await approveUserMutation.mutateAsync({
        userId,
        adminNotes: adminNotes || undefined,
      });
      setAdminNotes('');
      setSelectedUserId(null);
      refetch();
    } catch (error) {
      logger.error(LogCategory.ADMIN, 'Failed to approve user', error);
    }
  };

  const handleRejectUser = async () => {
    if (!selectedUserId || !rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    try {
      await rejectUserMutation.mutateAsync({
        userId: selectedUserId,
        rejectionReason: rejectionReason.trim(),
        adminNotes: adminNotes || undefined,
      });
      setAdminNotes('');
      setRejectionReason('');
      setSelectedUserId(null);
      setShowRejectDialog(false);
      refetch();
    } catch (error) {
      logger.error(LogCategory.ADMIN, 'Failed to reject user', error);
    }
  };

  const handleVerifyIdentity = async (userId: string, verified: boolean) => {
    try {
      await verifyIdentityMutation.mutateAsync({
        userId,
        identityVerified: verified,
        verificationMethod: verified ? 'video_call' : 'manual',
      });
    } catch (error) {
      logger.error(LogCategory.ADMIN, 'Failed to update identity verification', error);
    }
  };

  const getStatusBadge = (status: UserStatus) => {
    const variants = {
      [UserStatus.PENDING]: { variant: 'secondary' as const, color: 'text-warning', icon: Clock },
      [UserStatus.ACTIVE]: { variant: 'default' as const, color: 'text-success', icon: CheckCircle },
      [UserStatus.BLOCKED]: { variant: 'destructive' as const, color: 'text-destructive', icon: XCircle },
      [UserStatus.SUSPENDED]: { variant: 'destructive' as const, color: 'text-destructive', icon: UserX },
      [UserStatus.DELETED]: { variant: 'outline' as const, color: 'text-muted-foreground', icon: XCircle },
      [UserStatus.INACTIVE]: { variant: 'outline' as const, color: 'text-muted-foreground', icon: Clock },
    };

    const config = variants[status];
    const Icon = config.icon;

    return (
      <Badge variant={config.variant} className="flex items-center space-x-1">
        <Icon className="w-3 h-3" />
        <span>{status}</span>
      </Badge>
    );
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">User Management</h1>
          <p className="text-muted-foreground">
            Manage user registrations and account statuses
          </p>
        </div>

        {pendingCount && pendingCount.count > 0 && (
          <Badge variant="secondary" className="text-warning">
            <Clock className="w-4 h-4 mr-1" />
            {pendingCount.count} Pending
          </Badge>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Filters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status-filter">Status</Label>
              <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as UserStatus | 'ALL')}>
                <SelectTrigger id="status-filter">
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value={UserStatus.PENDING}>Pending</SelectItem>
                  <SelectItem value={UserStatus.ACTIVE}>Active</SelectItem>
                  <SelectItem value={UserStatus.BLOCKED}>Blocked</SelectItem>
                  <SelectItem value={UserStatus.SUSPENDED}>Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="search">Search Users</Label>
              <Input
                id="search"
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Users className="w-5 h-5" />
            <span>Users</span>
          </CardTitle>
          <CardDescription>
            {isLoading ? 'Loading users...' : `Found ${users?.length || 0} users`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-muted-foreground">Loading users...</p>
            </div>
          ) : !users || users.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">No users found</p>
            </div>
          ) : (
            <div className="space-y-4">
              {users.map((user) => (
                <div key={user.id} className="border rounded-lg p-4 space-y-3">
                  {/* User Header */}
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <Link
                          href={`/admin/users/profile/${user.id}`}
                          className="font-medium hover:text-primary transition-colors cursor-pointer"
                        >
                          {user.nickname || user.email?.split('@')[0] || 'Unknown'}
                        </Link>
                        {getStatusBadge(user.status)}
                      </div>
                      <p className="text-sm text-muted-foreground">{user.email}</p>
                      <p className="text-xs text-muted-foreground">
                        Registered: {formatDate(user.createdAt)}
                      </p>
                    </div>

                    <div className="text-right space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-muted-foreground">Profile:</span>
                        <Badge variant={user.hasProfile ? 'default' : 'outline'}>
                          {user.hasProfile ? `${user.profileCompleteness}%` : 'None'}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-muted-foreground">Email:</span>
                        <Badge variant={user.emailVerified ? 'default' : 'outline'}>
                          {user.emailVerified ? 'Verified' : 'Unverified'}
                        </Badge>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-muted-foreground">Identity:</span>
                        <VerifiedBadge
                          verified={(user as { identityVerified?: boolean }).identityVerified ?? false}
                          size='sm'
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actions for Pending Users */}
                  {user.status === UserStatus.PENDING && (
                    <>
                      <Separator />
                      <div className="space-y-3">
                        <div className="space-y-2">
                          <Label htmlFor={`notes-${user.id}`}>Admin Notes (Optional)</Label>
                          <Textarea
                            id={`notes-${user.id}`}
                            placeholder="Add any notes about this user..."
                            value={selectedUserId === user.id ? adminNotes : ''}
                            onChange={(e) => {
                              setSelectedUserId(user.id);
                              setAdminNotes(e.target.value);
                            }}
                            rows={2}
                          />
                        </div>

                        <div className="flex space-x-2">
                          <Button
                            onClick={() => handleApproveUser(user.id)}
                            disabled={approveUserMutation.isPending}
                            className="flex-1"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Approve User
                          </Button>

                          <Button
                            variant="destructive"
                            onClick={() => {
                              setSelectedUserId(user.id);
                              setShowRejectDialog(true);
                            }}
                            disabled={rejectUserMutation.isPending}
                            className="flex-1"
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Reject User
                          </Button>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Info for Non-Pending Users */}
                  {user.status !== UserStatus.PENDING && (
                    <>
                      <Separator />
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="text-xs text-muted-foreground">
                            Last updated: {formatDate(user.updatedAt)}
                          </div>
                          <AdminDeleteUserDialog
                            userId={user.id}
                            userEmail={user.email}
                            onSuccess={refetch}
                          />
                        </div>

                        <div className="flex space-x-2">
                          {(user as { identityVerified?: boolean }).identityVerified ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleVerifyIdentity(user.id, false)}
                              disabled={verifyIdentityMutation.isPending}
                            >
                              <ShieldOff className="w-4 h-4 mr-2" />
                              Revoke Verification
                            </Button>
                          ) : (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handleVerifyIdentity(user.id, true)}
                              disabled={verifyIdentityMutation.isPending}
                            >
                              <BadgeCheck className="w-4 h-4 mr-2" />
                              Verify Identity
                            </Button>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reject User Dialog */}
      {showRejectDialog && selectedUserId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <Card className="w-full max-w-md">
            <CardHeader>
              <CardTitle className="text-destructive">Reject User</CardTitle>
              <CardDescription>
                Please provide a reason for rejecting this user. They will be notified via email.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="rejection-reason">Rejection Reason *</Label>
                <Textarea
                  id="rejection-reason"
                  placeholder="Please explain why this user is being rejected..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  rows={3}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-notes-reject">Internal Notes (Optional)</Label>
                <Textarea
                  id="admin-notes-reject"
                  placeholder="Internal notes for admin reference..."
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowRejectDialog(false);
                    setRejectionReason('');
                    setAdminNotes('');
                    setSelectedUserId(null);
                  }}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleRejectUser}
                  disabled={!rejectionReason.trim() || rejectUserMutation.isPending}
                  className="flex-1"
                >
                  {rejectUserMutation.isPending ? 'Rejecting...' : 'Reject User'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
