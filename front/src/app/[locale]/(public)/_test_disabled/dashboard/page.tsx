'use client';

import Loading from '@/components/ui/Loading';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RequireAuth } from '@/guards/RouteGuard';
import { useAuthApi, useCurrentUser } from '@/hooks/api/useAuthApi';
import { dateUtils } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

// Separate the dashboard content from the route protection
function DashboardContent() {
  const { logoutUser } = useAuthApi();

  // These hooks only run if RouteGuard allows the component to render
  const { data: user, isLoading: isUserLoading, error: userError } = useCurrentUser();

  // Use store for auth status only
  const { isAuthenticated, accessToken, isInitialized } = useAuthStore();

  // Debug: Check localStorage content
  const localStorageData = typeof window !== 'undefined'
    ? localStorage.getItem('auth-store')
    : null;

  // Show loading while user data is being fetched
  if (isUserLoading) {
    return (
      <RequireAuth>
        <div className="container mx-auto py-8 space-y-8">
          <div className="flex items-center justify-center min-h-32">
            <Loading size="lg" variant="spinner" description='Loading user data...' />
            <span className="ml-3 text-muted-foreground">Loading user data...</span>
          </div>
        </div>
      </RequireAuth>
    );
  }

  // Show error if user data failed to load
  if (userError) {
    return (
      <RequireAuth>
        <div className="container mx-auto py-8 space-y-8">
          <div className="flex items-center justify-center min-h-32">
            <div className="text-center">
              <p className="text-error mb-4">Failed to load user data</p>
              <Button onClick={() => window.location.reload()}>
                Retry
              </Button>
            </div>
          </div>
        </div>
      </RequireAuth>
    );
  }

  return (
    <div className='container mx-auto py-8 space-y-8'>
        <div className='flex items-center justify-between'>
          <h1 className='text-3xl font-bold tracking-tight'>Dashboard</h1>
          <p className='text-muted-foreground'>
            Welcome back, {user?.nickname || 'friend'}!
          </p>
        </div>

        {/* Debug Info Card */}
        <Card className="border-info/20 bg-info/10">
          <CardHeader>
            <CardTitle className="text-info">🔍 Auth Debug Info</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <strong>Is Authenticated:</strong> {isAuthenticated ? '✅ Yes' : '❌ No'}
              </div>
              <div>
                <strong>Is Initialized:</strong> {isInitialized ? '✅ Yes' : '❌ No'}
              </div>
              <div>
                <strong>Has Access Token:</strong> {accessToken ? '✅ Yes' : '❌ No'}
              </div>
              <div>
                <strong>Has User Data:</strong> {user ? '✅ Yes' : '❌ No'}
              </div>
              <div>
                <strong>User Loading:</strong> {isUserLoading ? '🔄 Loading' : '✅ Complete'}
              </div>
              <div>
                <strong>User Error:</strong> {userError ? '❌ Error' : '✅ None'}
              </div>
            </div>

            {/* localStorage Debug */}
            <div className="mt-4 p-3 bg-muted/50 rounded" suppressHydrationWarning>
              <strong>📦 localStorage Content:</strong>
              <p className="text-xs text-muted-foreground mt-1">
                🔒 Note: User data is fetched via React Query (not stored in localStorage)
              </p>
              <pre className="mt-2 text-xs overflow-auto max-h-32">
                {localStorageData || 'null'}
              </pre>
            </div>

            {user && (
              <div className="mt-4 p-2 bg-success/20 rounded">
                <strong className="text-success">
                  ✅ User loaded via React Query: {user.nickname || user.email?.split('@')[0] || 'Unknown'} ({user.email})
                </strong>
                <p className="text-xs text-success/80 mt-1">
                  User data auto-fetched from /auth/me endpoint and cached by React Query
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <div className='grid gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Total Posts</CardTitle>
              <svg
                xmlns='http://www.w3.org/2000/svg'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='2'
                className='h-4 w-4 text-muted-foreground'
              >
                <path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' />
                <circle cx='9' cy='7' r='4' />
                <path d='M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' />
              </svg>
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>1,234</div>
              <p className='text-xs text-muted-foreground'>
                +20.1% from last month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Friends</CardTitle>
              <svg
                xmlns='http://www.w3.org/2000/svg'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='2'
                className='h-4 w-4 text-muted-foreground'
              >
                <path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' />
                <circle cx='9' cy='7' r='4' />
                <path d='M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' />
              </svg>
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>567</div>
              <p className='text-xs text-muted-foreground'>
                +15.2% from last month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>Messages</CardTitle>
              <svg
                xmlns='http://www.w3.org/2000/svg'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='2'
                className='h-4 w-4 text-muted-foreground'
              >
                <rect width='20' height='14' x='2' y='5' rx='2' />
                <path d='M2 10l8.586 5.657a2 2 0 002.828 0L22 10' />
              </svg>
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>89</div>
              <p className='text-xs text-muted-foreground'>
                +5.7% from last month
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
              <CardTitle className='text-sm font-medium'>
                Notifications
              </CardTitle>
              <svg
                xmlns='http://www.w3.org/2000/svg'
                viewBox='0 0 24 24'
                fill='none'
                stroke='currentColor'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='2'
                className='h-4 w-4 text-muted-foreground'
              >
                <path d='M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9' />
                <path d='M13.73 21a2 2 0 0 1-3.46 0' />
              </svg>
            </CardHeader>
            <CardContent>
              <div className='text-2xl font-bold'>12</div>
              <p className='text-xs text-muted-foreground'>New notifications</p>
            </CardContent>
          </Card>
        </div>

        <div className='grid gap-4 md:grid-cols-2'>
          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className='space-y-4'>
                <div className='flex items-center space-x-4'>
                  <div className='w-2 h-2 bg-primary rounded-full'></div>
                  <div>
                    <p className='text-sm font-medium'>
                      You posted a new update
                    </p>
                    <p className='text-xs text-muted-foreground'>2 hours ago</p>
                  </div>
                </div>
                <div className='flex items-center space-x-4'>
                  <div className='w-2 h-2 bg-success rounded-full'></div>
                  <div>
                    <p className='text-sm font-medium'>John liked your post</p>
                    <p className='text-xs text-muted-foreground'>4 hours ago</p>
                  </div>
                </div>
                <div className='flex items-center space-x-4'>
                  <div className='w-2 h-2 bg-warning rounded-full'></div>
                  <div>
                    <p className='text-sm font-medium'>
                      New friend request from Sarah
                    </p>
                    <p className='text-xs text-muted-foreground'>1 day ago</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className='grid gap-2'>
                <button className='flex items-center space-x-2 p-3 text-left rounded-lg border border-border hover:bg-accent hover:text-accent-foreground transition-colors'>
                  <svg
                    className='w-4 h-4'
                    fill='currentColor'
                    viewBox='0 0 20 20'
                  >
                    <path d='M10 12a2 2 0 100-4 2 2 0 000 4z' />
                    <path
                      fillRule='evenodd'
                      d='M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z'
                      clipRule='evenodd'
                    />
                  </svg>
                  <span>Create New Post</span>
                </button>
                <button className='flex items-center space-x-2 p-3 text-left rounded-lg border border-border hover:bg-accent hover:text-accent-foreground transition-colors'>
                  <svg
                    className='w-4 h-4'
                    fill='currentColor'
                    viewBox='0 0 20 20'
                  >
                    <path
                      fillRule='evenodd'
                      d='M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-6-3a2 2 0 11-4 0 2 2 0 014 0zm-2 4a5 5 0 00-4.546 2.916A5.986 5.986 0 0010 16a5.986 5.986 0 004.546-2.084A5 5 0 0010 11z'
                      clipRule='evenodd'
                    />
                  </svg>
                  <span>Find Friends</span>
                </button>
                <button className='flex items-center space-x-2 p-3 text-left rounded-lg border border-border hover:bg-accent hover:text-accent-foreground transition-colors'>
                  <svg
                    className='w-4 h-4'
                    fill='currentColor'
                    viewBox='0 0 20 20'
                  >
                    <path
                      fillRule='evenodd'
                      d='M2.166 4.999A11.954 11.954 0 0010 1.944 11.954 11.954 0 0017.834 5c.11.65.166 1.32.166 2.001 0 5.225-3.34 9.67-8 11.317C5.34 16.67 2 12.225 2 7c0-.682.057-1.35.166-2.001zm11.541 3.708a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z'
                      clipRule='evenodd'
                    />
                  </svg>
                  <span>View Messages</span>
                </button>
                {/* Logout button */}
                <Button
                  variant='outline'
                  onClick={() => {
                    // Logout
                    logoutUser();
                  }}
                >
                  Logout
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>User Profile</CardTitle>
          </CardHeader>
          <CardContent>
            <div className='space-y-4'>
              <div className='flex items-center space-x-4'>
                <div className='w-2 h-2 bg-primary rounded-full'></div>
                <div>
                  <p className='text-sm font-medium'>
                    {user?.nickname || user?.email?.split('@')[0] || 'Unknown'}
                  </p>
                  <p className='text-xs text-muted-foreground'>{user?.email}</p>
                </div>
              </div>
              <div className='flex items-center space-x-4'>
                <div className='w-2 h-2 bg-success rounded-full'></div>
                <div>
                  <p className='text-sm font-medium'>{user?.phoneNumber}</p>
                  <p className='text-xs text-muted-foreground'>
                    {user?.gender}
                  </p>
                </div>
              </div>
              <div className='flex items-center space-x-4'>
                <div className='w-2 h-2 bg-warning rounded-full'></div>
                <div>
                  <p className='text-sm font-medium'>{user?.pronouns}</p>
                  <p className='text-xs text-muted-foreground'>
                    {user?.dateOfBirth ? (
                      <>
                        {dateUtils.format(user.dateOfBirth)} ({dateUtils.calculateAge(user.dateOfBirth)} years old)
                      </>
                    ) : (
                      'Date of birth not provided'
                    )}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
{/* Raw user data as json */}
        <Card>
          <CardHeader>
            <CardTitle>Raw User Data</CardTitle>
          </CardHeader>
          <CardContent>
            <pre>{JSON.stringify(user, null, 2)}</pre>
          </CardContent>
        </Card>
      </div>
  );
}

// Main component - RouteGuard prevents DashboardContent from running if not authenticated
export default function DashboardPage() {
  return (
    <RequireAuth>
      <DashboardContent />
    </RequireAuth>
  );
}
