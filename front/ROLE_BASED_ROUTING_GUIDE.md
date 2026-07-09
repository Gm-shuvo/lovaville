# 🔐 Role-Based Private Routes Guide

## Overview

This guide covers how to implement **role-based private routes** in your Next.js application with authentication and authorization. The system provides multiple layers of protection:

1. **Server-side Middleware** - Fast route protection at the server level
2. **Client-side Route Guards** - Component-level authentication checks
3. **Conditional Rendering** - Show/hide UI based on roles
4. **Higher-order Components** - Reusable authentication wrappers

## 🏗️ System Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────────┐
│   Middleware    │    │   Route Guards   │    │ Conditional Render  │
│   (Server)      │────│   (Client)       │────│    (Components)     │
│                 │    │                  │    │                     │
│ • URL Protection│    │ • Page Protection│    │ • UI Protection     │
│ • Role Checking │    │ • Loading States │    │ • Role-based UI     │
│ • Redirects     │    │ • Error Handling │    │ • Dynamic Content   │
└─────────────────┘    └──────────────────┘    └─────────────────────┘
```

## 🛠️ Core Components

### 1. RouteGuard Component

The main component for protecting pages and sections:

```tsx
import { RouteGuard, RequireAuth, RequireAdmin } from '@/components/auth/RouteGuard';
import { UserRole } from '@app/common/enums/user-role.enum';

// Basic authentication
<RequireAuth>
  <Dashboard />
</RequireAuth>

// Admin-only content
<RequireAdmin>
  <AdminPanel />
</RequireAdmin>

// Custom role requirements
<RouteGuard
  requireAuth
  requiredRoles={[UserRole.ADMIN, UserRole.MODERATOR]}
  requireAllRoles={false} // ANY of the roles (default)
>
  <ModerationPanel />
</RouteGuard>

// All roles required
<RouteGuard
  requireAuth
  requiredRoles={[UserRole.ADMIN, UserRole.MODERATOR]}
  requireAllRoles={true} // ALL roles required
>
  <SuperAdminPanel />
</RouteGuard>
```

### 2. Higher-Order Components (HOCs)

Wrap components with authentication:

```tsx
import { withAuth, withAuthRequired, withAdminRequired } from '@/components/auth/withAuth';

// Wrap any component
const ProtectedComponent = withAuth(MyComponent, {
  requireAuth: true,
  requiredRoles: [UserRole.MODERATOR],
});

// Convenience HOCs
const AuthenticatedPage = withAuthRequired(PageComponent);
const AdminOnlyPage = withAdminRequired(AdminComponent);
const ModeratorPage = withModeratorRequired(ModeratorComponent);
```

### 3. Conditional Rendering

Show/hide UI elements based on authentication and roles:

```tsx
import {
  ShowIfAuthenticated,
  ShowIfAdmin,
  ShowIfRole,
  ConditionalRender
} from '@/components/auth/ConditionalRender';

// Basic authentication check
<ShowIfAuthenticated fallback={<LoginPrompt />}>
  <UserDashboard />
</ShowIfAuthenticated>

// Role-based rendering
<ShowIfAdmin>
  <DeleteButton />
</ShowIfAdmin>

<ShowIfRole roles={[UserRole.MODERATOR, UserRole.ADMIN]}>
  <ModerationTools />
</ShowIfRole>

// Custom condition
<ConditionalRender
  condition={(auth) => auth.isAuthenticated && auth.user?.isVerified}
  fallback={<VerifyAccountPrompt />}
>
  <PremiumFeatures />
</ConditionalRender>
```

## 📁 Next.js App Router Integration

### Page Protection

#### Option 1: Component Wrapper (Recommended)

```tsx
// app/(protected)/dashboard/page.tsx
import { RequireAuth } from '@/components/auth/RouteGuard';

export default function DashboardPage() {
  return (
    <RequireAuth>
      <div className="container mx-auto py-8">
        <h1>Dashboard</h1>
        {/* Page content */}
      </div>
    </RequireAuth>
  );
}
```

#### Option 2: Layout Protection

```tsx
// app/(protected)/layout.tsx
import { AuthLayout } from '@/components/auth/withAuth';

export default function ProtectedLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <AuthLayout requireAuth requiredRoles={[UserRole.USER]}>
      <div className="min-h-screen bg-background">
        <Header />
        <main>{children}</main>
        <Footer />
      </div>
    </AuthLayout>
  );
}
```

#### Option 3: HOC Page Wrapper

```tsx
// app/admin/page.tsx
import { withAdminRequired } from '@/components/auth/withAuth';

function AdminPage() {
  return (
    <div>
      <h1>Admin Panel</h1>
      {/* Admin content */}
    </div>
  );
}

export default withAdminRequired(AdminPage);
```

### Nested Route Protection

```tsx
// app/(protected)/(admin)/layout.tsx
import { RequireAdmin } from '@/components/auth/RouteGuard';

export default function AdminLayout({
  children
}: {
  children: React.ReactNode
}) {
  return (
    <RequireAdmin fallbackUrl="/unauthorized">
      <div className="admin-layout">
        <AdminSidebar />
        <main className="admin-content">
          {children}
        </main>
      </div>
    </RequireAdmin>
  );
}
```

## 🚀 Usage Examples

### 1. Social Media Dashboard

```tsx
// components/Dashboard.tsx
import {
  ShowIfAuthenticated,
  ShowIfAdmin,
  ShowIfModerator
} from '@/components/auth/ConditionalRender';

export function Dashboard() {
  return (
    <div className="dashboard">
      <h1>Social Media Dashboard</h1>

      {/* Always visible */}
      <WelcomeSection />

      {/* User content */}
      <ShowIfAuthenticated>
        <UserStats />
        <PostsFeed />
      </ShowIfAuthenticated>

      {/* Moderator tools */}
      <ShowIfModerator>
        <div className="moderator-panel">
          <h2>Moderation Tools</h2>
          <ReportedContentList />
          <UserManagement />
        </div>
      </ShowIfModerator>

      {/* Admin-only section */}
      <ShowIfAdmin>
        <div className="admin-panel">
          <h2>Admin Panel</h2>
          <SystemSettings />
          <DatabaseStats />
        </div>
      </ShowIfAdmin>
    </div>
  );
}
```

### 2. Navigation Menu

```tsx
// components/Navigation.tsx
import { AuthNavItem, ShowIfAuthenticated } from '@/components/auth/ConditionalRender';
import { UserRole } from '@app/common/enums/user-role.enum';

export function Navigation() {
  return (
    <nav className="navigation">
      {/* Public links */}
      <a href="/">Home</a>
      <a href="/about">About</a>

      {/* Authenticated user links */}
      <AuthNavItem href="/dashboard" requireAuth>
        Dashboard
      </AuthNavItem>

      <AuthNavItem href="/profile" requireAuth>
        Profile
      </AuthNavItem>

      {/* Role-based links */}
      <AuthNavItem
        href="/moderator"
        requiredRoles={[UserRole.ADMIN, UserRole.MODERATOR]}
      >
        Moderation
      </AuthNavItem>

      <AuthNavItem
        href="/admin"
        requiredRoles={[UserRole.ADMIN]}
      >
        Admin Panel
      </AuthNavItem>

      {/* Auth state dependent */}
      <ShowIfAuthenticated
        fallback={
          <>
            <a href="/login">Login</a>
            <a href="/register">Register</a>
          </>
        }
      >
        <UserMenu />
      </ShowIfAuthenticated>
    </nav>
  );
}
```

### 3. Action Buttons

```tsx
// components/PostActions.tsx
import { ShowIfAdmin, ShowIfModerator } from '@/components/auth/ConditionalRender';

export function PostActions({ post }: { post: Post }) {
  return (
    <div className="post-actions">
      {/* Standard user actions */}
      <LikeButton post={post} />
      <ShareButton post={post} />

      {/* Moderator actions */}
      <ShowIfModerator>
        <button
          onClick={() => reportPost(post.id)}
          className="text-yellow-600"
        >
          Report
        </button>
        <button
          onClick={() => hidePost(post.id)}
          className="text-orange-600"
        >
          Hide
        </button>
      </ShowIfModerator>

      {/* Admin actions */}
      <ShowIfAdmin>
        <button
          onClick={() => deletePost(post.id)}
          className="text-red-600"
        >
          Delete
        </button>
        <button
          onClick={() => banUser(post.userId)}
          className="text-red-800"
        >
          Ban User
        </button>
      </ShowIfAdmin>
    </div>
  );
}
```

### 4. Complex Conditional Logic

```tsx
// components/PremiumFeatures.tsx
import { ConditionalRender } from '@/components/auth/ConditionalRender';

export function PremiumFeatures() {
  return (
    <ConditionalRender
      condition={(auth) => {
        // Complex business logic
        const isPremium = auth.user?.subscription === 'premium';
        const isVerified = auth.user?.isVerified;
        const hasPaymentMethod = auth.user?.hasPaymentMethod;

        return auth.isAuthenticated && isPremium && isVerified && hasPaymentMethod;
      }}
      fallback={
        <div className="upgrade-prompt">
          <h3>Premium Features</h3>
          <p>Upgrade to access advanced features</p>
          <UpgradeButton />
        </div>
      }
    >
      <div className="premium-content">
        <h3>Premium Features</h3>
        <AdvancedAnalytics />
        <PrioritySupport />
        <CustomThemes />
      </div>
    </ConditionalRender>
  );
}
```

## 🔧 Middleware Configuration

The middleware automatically protects routes based on the configuration:

```tsx
// middleware.ts
const routeConfig = {
  publicRoutes: ['/', '/login', '/register'],
  protectedRoutes: ['/dashboard', '/profile'],
  roleBasedRoutes: {
    '/admin': [UserRole.ADMIN],
    '/admin/*': [UserRole.ADMIN],
    '/moderator': [UserRole.ADMIN, UserRole.MODERATOR],
  },
};
```

### Customizing Route Protection

Add new protected routes by updating the middleware configuration:

```tsx
// Add to routeConfig
protectedRoutes: [
  '/dashboard',
  '/profile',
  '/posts/create',    // New protected route
  '/settings',        // New protected route
],

roleBasedRoutes: {
  '/admin': [UserRole.ADMIN],
  '/moderator': [UserRole.ADMIN, UserRole.MODERATOR],
  '/premium': [UserRole.PREMIUM_USER],     // New role-based route
  '/beta': [UserRole.BETA_TESTER],         // New role-based route
},
```

## 🚦 Route Patterns

### Public Routes
- `/` - Home page
- `/login` - Login page
- `/register` - Registration page
- `/about` - About page

### Protected Routes (Authentication Required)
- `/dashboard` - User dashboard
- `/profile` - User profile
- `/settings` - User settings
- `/posts` - User's posts
- `/messages` - Messages

### Role-Based Routes
- `/admin/*` - Admin only (UserRole.ADMIN)
- `/moderator/*` - Moderators + Admins (UserRole.MODERATOR | UserRole.ADMIN)
- `/premium/*` - Premium users (UserRole.PREMIUM)

## ⚡ Best Practices

### 1. **Layered Security**
```tsx
// ✅ Good: Multiple layers of protection
// 1. Middleware checks the route
// 2. Component guards protect the page
// 3. Conditional rendering hides sensitive UI

<RequireAdmin> {/* Component guard */}
  <AdminPanel>
    <ShowIfAdmin> {/* UI protection */}
      <DeleteUserButton />
    </ShowIfAdmin>
  </AdminPanel>
</RequireAdmin>
```

### 2. **Graceful Fallbacks**
```tsx
// ✅ Good: Provide meaningful fallbacks
<ShowIfAdmin
  fallback={
    <div className="text-center p-4">
      <p>Admin access required</p>
      <ContactSupportButton />
    </div>
  }
>
  <AdminTools />
</ShowIfAdmin>
```

### 3. **Performance Optimization**
```tsx
// ✅ Good: Use specific selectors
const { isAdmin } = useUserRoles();
const { isAuthenticated } = useIsAuthenticated();

// ❌ Avoid: Using full auth object unnecessarily
const auth = useAuth(); // Gets all auth state
```

### 4. **Error Handling**
```tsx
// ✅ Good: Handle loading and error states
<RouteGuard
  requireAuth
  loadingComponent={<LoadingSpinner />}
  unauthorizedComponent={<CustomUnauthorized />}
>
  <ProtectedContent />
</RouteGuard>
```

## 🧪 Testing Route Protection

### 1. Unit Testing Components

```tsx
// __tests__/RouteGuard.test.tsx
import { render } from '@testing-library/react';
import { RouteGuard } from '@/components/auth/RouteGuard';

// Mock the auth hook
jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    userRoles: [UserRole.USER],
    isInitialized: true,
  }),
}));

test('renders children when user is authenticated', () => {
  render(
    <RouteGuard requireAuth>
      <div>Protected Content</div>
    </RouteGuard>
  );

  expect(screen.getByText('Protected Content')).toBeInTheDocument();
});
```

### 2. Integration Testing

```tsx
// __tests__/AuthFlow.test.tsx
import { render, fireEvent } from '@testing-library/react';

test('admin can access admin panel', () => {
  // Mock admin user
  mockAuthStore({
    isAuthenticated: true,
    userRoles: [UserRole.ADMIN]
  });

  render(<AdminPage />);

  expect(screen.getByText('Admin Panel')).toBeInTheDocument();
  expect(screen.getByText('Delete User')).toBeInTheDocument();
});
```

## 📋 Quick Reference

### Components

| Component | Purpose | Example |
|-----------|---------|---------|
| `RouteGuard` | Page-level protection | `<RouteGuard requireAuth>` |
| `ShowIfAuthenticated` | Conditional UI | `<ShowIfAuthenticated>` |
| `ShowIfRole` | Role-based UI | `<ShowIfRole roles={[UserRole.ADMIN]}>` |
| `withAuth` | HOC wrapper | `withAuth(Component, options)` |
| `AuthNavItem` | Navigation links | `<AuthNavItem href="/admin" requiredRoles={[UserRole.ADMIN]}>` |

### Hooks

| Hook | Purpose | Returns |
|------|---------|---------|
| `useAuth()` | Full auth state | `{ user, isAuthenticated, login, logout, ... }` |
| `useIsAuthenticated()` | Auth status only | `{ isAuthenticated, isInitialized }` |
| `useUserRoles()` | Role checking | `{ roles, hasRole, hasAnyRole, isAdmin }` |

### User Roles

```tsx
enum UserRole {
  USER = 'USER',
  MODERATOR = 'MODERATOR',
  ADMIN = 'ADMIN',
  PREMIUM = 'PREMIUM',
  BETA_TESTER = 'BETA_TESTER',
}
```

## 🔒 Security Considerations

1. **Never rely solely on client-side protection** - Always validate on the server
2. **Use HTTPS in production** for secure cookie transmission
3. **Implement rate limiting** for authentication endpoints
4. **Log security events** for monitoring and alerts
5. **Regularly rotate JWT secrets** and implement proper key management
6. **Use Content Security Policy (CSP)** headers
7. **Implement proper session timeout** and cleanup

---

This guide provides a comprehensive foundation for implementing role-based routing in your Next.js application. The system is flexible, secure, and follows React best practices for optimal performance and user experience.
