'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { type PendingPostModeration, usePendingPosts, usePendingUsersCount, useUserDemographics, useUserGrowthStats, useUserStatistics, useUsersByStatus } from '@/hooks/api/useAdminApi';
import { usePendingReportsCount } from '@/hooks/api/useProfileReportApi';
import { UserStatus } from '@app/common/enums/user-status.enum';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Calendar,
  Clock,
  FileText,
  Globe,
  Shield,
  TrendingUp,
  UserCheck,
  UserPlus,
  UserX,
  Users
} from 'lucide-react';
import Link from 'next/link';

/**
 * Admin Dashboard
 *
 * Overview page for admin functionality including:
 * - Pending user count
 * - Recent user registrations
 * - Quick actions
 * - System statistics
 */
export default function AdminDashboardPage() {
  const { data: pendingCount, isLoading: isPendingLoading } = usePendingUsersCount();
  const { data: pendingUsers, isLoading: isPendingUsersLoading } = useUsersByStatus(
    UserStatus.PENDING,
    5 // Show only 5 most recent
  );

  // Enhanced statistics
  const { data: statistics, isLoading: isStatsLoading } = useUserStatistics();
  const { data: growthStats, isLoading: isGrowthLoading } = useUserGrowthStats(7); // Last 7 days
  const { data: demographics, isLoading: isDemographicsLoading } = useUserDemographics();

  // Post moderation statistics
  const { data: pendingPosts, isLoading: isPendingPostsLoading } = usePendingPosts(5);

  // Profile report statistics
  const { data: pendingReportsCount, isLoading: isPendingReportsLoading } = usePendingReportsCount();

  const getAuthorDisplayName = (post: PendingPostModeration) => {
    if (!post.author) return 'Unknown User';
    return post.author.nickname || post.author.fullName ||
           `${post.author.firstName || ''} ${post.author.lastName || ''}`.trim() ||
           'User #' + post.author.id.substring(0, 8);
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        <div className="p-2 bg-primary/10 rounded-lg">
          <Shield className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight">Admin Dashboard</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Manage users and monitor platform activity
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Pending Users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">
              {isPendingLoading || isStatsLoading ? '...' : statistics?.pendingUsers || pendingCount?.count || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Users waiting for approval
            </p>
          </CardContent>
        </Card>

        {/* Total Users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isStatsLoading ? '...' : statistics?.totalUsers.toLocaleString() || '--'}
            </div>
            <p className="text-xs text-muted-foreground">
              All registered users
            </p>
          </CardContent>
        </Card>

        {/* Active Users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <UserCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">
              {isStatsLoading ? '...' : statistics?.activeUsers.toLocaleString() || '--'}
            </div>
            <p className="text-xs text-muted-foreground">
              Users with active status
            </p>
          </CardContent>
        </Card>

        {/* Blocked Users */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Blocked Users</CardTitle>
            <UserX className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">
              {isStatsLoading ? '...' : statistics?.blockedUsers.toLocaleString() || '--'}
            </div>
            <p className="text-xs text-muted-foreground">
              Users blocked from platform
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Post Moderation & Profile Reports Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg sm:text-xl">Pending Posts</CardTitle>
              <CardDescription>Posts waiting for moderation approval</CardDescription>
            </div>
            <FileText className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-warning">
                    {isPendingPostsLoading ? '...' : pendingPosts?.length || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">Posts awaiting review</p>
                </div>
                <Link href="/admin/posts/pending">
                  <Button size="sm">
                    Review Posts
                  </Button>
                </Link>
              </div>

              {pendingPosts && pendingPosts.length > 0 && (
                <div className="space-y-2 pt-4 border-t">
                  <p className="text-sm font-medium text-muted-foreground">Recent Submissions:</p>
                  {pendingPosts.slice(0, 3).map((post) => (
                    <div
                      key={post.id}
                      className="flex items-start justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {post.content.substring(0, 60)}
                          {post.content.length > 60 ? '...' : ''}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          By {getAuthorDisplayName(post)} • {formatDate(new Date(post.createdAt))}
                        </p>
                      </div>
                      <Badge variant="outline" className="ml-2 shrink-0">
                        {post.decision}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg sm:text-xl">Profile Reports</CardTitle>
              <CardDescription>User-reported profiles needing review</CardDescription>
            </div>
            <AlertTriangle className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-3xl font-bold text-destructive">
                    {isPendingReportsLoading ? '...' : pendingReportsCount || 0}
                  </div>
                  <p className="text-sm text-muted-foreground">Reports awaiting action</p>
                </div>
                <Link href="/admin/reports">
                  <Button size="sm" variant="destructive">
                    Review Reports
                  </Button>
                </Link>
              </div>

              {pendingReportsCount && pendingReportsCount > 0 && (
                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-destructive/10">
                    <div className="flex items-center space-x-2">
                      <AlertTriangle className="h-4 w-4 text-destructive" />
                      <p className="text-sm font-medium">Action required</p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {pendingReportsCount} pending report{pendingReportsCount > 1 ? 's' : ''}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Growth and Activity Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
        {/* New Users Today */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">New Users Today</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">
              {isStatsLoading ? '...' : statistics?.newUsersToday.toLocaleString() || '0'}
            </div>
            <p className="text-xs text-muted-foreground">
              Registered in the last 24 hours
            </p>
          </CardContent>
        </Card>

        {/* Weekly Growth */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Weekly Growth</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">
              {isStatsLoading ? '...' : statistics?.newUsersThisWeek.toLocaleString() || '0'}
            </div>
            <p className="text-xs text-muted-foreground">
              New users this week
            </p>
          </CardContent>
        </Card>

        {/* Profile Completion */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Profile Completion</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isStatsLoading ? '...' : `${statistics?.averageProfileCompleteness || 0}%`}
            </div>
            <Progress
              value={statistics?.averageProfileCompleteness || 0}
              className="mt-2"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Average profile completeness
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Pending Users */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
          <div>
            <CardTitle className="text-base sm:text-lg">Recent Pending Users</CardTitle>
            <CardDescription className="text-sm">
              Users waiting for approval - most recent first
            </CardDescription>
          </div>
          <Link href="/admin/users">
            <Button variant="outline" size="sm" className="w-full sm:w-auto">
              View All
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {isPendingUsersLoading ? (
            <div className="text-center py-4">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
              <p className="mt-2 text-sm text-muted-foreground">Loading...</p>
            </div>
          ) : !pendingUsers || pendingUsers.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">No pending users</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingUsers.map((user) => (
                <div key={user.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3 border rounded-lg">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                      <Link
                        href={`/admin/users/profile/${user.id}`}
                        className="font-medium hover:text-primary transition-colors cursor-pointer text-sm sm:text-base truncate"
                      >
                        {user.nickname || user.email?.split('@')[0] || 'Unknown'}
                      </Link>
                      <Badge variant="secondary" className="text-xs w-fit">
                        {user.hasProfile ? `${user.profileCompleteness}% Profile` : 'No Profile'}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDate(user.createdAt)}
                    </p>
                  </div>

                  <Badge variant="secondary" className="text-warning w-fit">
                    <Clock className="w-3 h-3 mr-1" />
                    <span className="hidden sm:inline">Pending</span>
                    <span className="sm:hidden">⏳</span>
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Demographics Overview */}
      {demographics && !isDemographicsLoading && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          {/* Age Distribution */}
          <Card>
            <CardHeader className="pb-3 sm:pb-6">
              <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>Age Distribution</span>
              </CardTitle>
              <CardDescription className="text-sm">User demographics by age group</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {Object.entries(demographics.ageGroups).map(([ageGroup, count]) => (
                  <div key={ageGroup} className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-medium truncate">{ageGroup}</span>
                    <div className="flex items-center space-x-2 flex-shrink-0">
                      <div className="w-16 sm:w-20 bg-muted rounded-full h-2">
                        <div
                          className="bg-primary h-2 rounded-full"
                          style={{
                            width: `${statistics?.totalUsers ? (count / statistics.totalUsers) * 100 : 0}%`
                          }}
                        />
                      </div>
                      <span className="text-xs sm:text-sm text-muted-foreground w-6 sm:w-8 text-right">
                        {count}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Top Locations */}
          <Card>
            <CardHeader className="pb-3 sm:pb-6">
              <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                <Globe className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>Top Locations</span>
              </CardTitle>
              <CardDescription className="text-sm">Most common user locations</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {demographics.topLocations.slice(0, 5).map((location, index) => (
                  <div key={location.location} className="flex items-center justify-between gap-2">
                    <div className="flex items-center space-x-2 min-w-0 flex-1">
                      <span className="text-xs bg-muted rounded px-2 py-1 flex-shrink-0">
                        #{index + 1}
                      </span>
                      <span className="text-xs sm:text-sm font-medium truncate">{location.location}</span>
                    </div>
                    <Badge variant="secondary" className="text-xs flex-shrink-0">
                      {location.count} users
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Growth Chart Preview */}
      {growthStats && !isGrowthLoading && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Calendar className="w-5 h-5" />
              <span>7-Day Growth Trend</span>
            </CardTitle>
            <CardDescription>Daily user registrations and activations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2">
              {growthStats.map((stat) => {
                const maxRegistrations = Math.max(...growthStats.map(s => s.newRegistrations));
                const height = maxRegistrations > 0 ? (stat.newRegistrations / maxRegistrations) * 100 : 0;

                return (
                  <div key={stat.date} className="flex flex-col items-center space-y-2">
                    <div className="w-full bg-muted rounded h-20 flex items-end">
                      <div
                        className="w-full bg-primary rounded-b"
                        style={{ height: `${height}%` }}
                      />
                    </div>
                    <div className="text-center">
                      <div className="text-xs font-medium">
                        {new Date(stat.date).toLocaleDateString('en-US', { weekday: 'short' })}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        +{stat.newRegistrations}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common administrative tasks and tools
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link href="/admin/users">
              <Button variant="outline" className="w-full justify-start h-auto p-4">
                <div className="flex flex-col items-start space-y-1">
                  <div className="flex items-center space-x-2">
                    <Users className="w-4 h-4" />
                    <span className="font-medium">Manage Users</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    View, approve, and manage all users
                  </span>
                </div>
              </Button>
            </Link>

            <Link href="/admin/users?status=PENDING">
              <Button variant="outline" className="w-full justify-start h-auto p-4">
                <div className="flex flex-col items-start space-y-1">
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4" />
                    <span className="font-medium">Review Pending</span>
                    {(statistics?.pendingUsers || 0) > 0 && (
                      <Badge variant="secondary" className="text-warning">
                        {statistics?.pendingUsers}
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Approve or reject pending users
                  </span>
                </div>
              </Button>
            </Link>

            <Link href="/admin/bio">
              <Button variant="outline" className="w-full justify-start h-auto p-4">
                <div className="flex flex-col items-start space-y-1">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4" />
                    <span className="font-medium">Bio Approvals</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Review and approve bio changes
                  </span>
                </div>
              </Button>
            </Link>

            <Link href="/admin/reports">
              <Button variant="outline" className="w-full justify-start h-auto p-4">
                <div className="flex flex-col items-start space-y-1">
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="font-medium">Profile Reports</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Review and process user reports
                  </span>
                </div>
              </Button>
            </Link>

            <Link href="/admin/analytics">
              <Button variant="outline" className="w-full justify-start h-auto p-4">
                <div className="flex flex-col items-start space-y-1">
                  <div className="flex items-center space-x-2">
                    <BarChart3 className="w-4 h-4" />
                    <span className="font-medium">Analytics</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    Detailed reports and insights
                  </span>
                </div>
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
