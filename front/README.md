# 🚀 Frontend Development Guide - Circle of Friends Plus

> A comprehensive guide for developing our modern social media application with Next.js, TypeScript, and shadcn/ui

---

## 📋 Table of Contents

1. [Tech Stack Overview](#tech-stack-overview)
2. [Project Structure](#project-structure)
3. [Development Workflow](#development-workflow)
4. [Component Architecture](#component-architecture)
5. [State Management](#state-management)
6. [API Integration](#api-integration)
7. [Form Handling](#form-handling)
8. [Styling Guidelines](#styling-guidelines)
9. [Best Practices](#best-practices)
10. [Performance Optimization](#performance-optimization)

---

## 🛠️ Tech Stack Overview

### Core Technologies
- **Next.js 15** - Full-stack React framework with App Router
- **React 19** - Latest React with concurrent features
- **TypeScript** - Type-safe development
- **Tailwind CSS 4** - Utility-first CSS framework

### UI & Components
- **shadcn/ui (New York style)** - Pre-built, accessible components
- **Radix UI** - Headless UI primitives
- **Lucide React** - Beautiful icon library
- **next-themes** - Dark/light mode support

### State & Data Management
- **Zustand** - Lightweight state management
- **React Query (@tanstack/react-query)** - Server state management
- **React Hook Form** - Performant form handling
- **Zod** - Schema validation

### HTTP & API
- **Axios** - HTTP client with interceptors
- **Simple API utilities** - Clean HTTP methods for React Query
- **Shared types** - From `@app/common` monorepo package

---

## 📁 Project Structure

```
src/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth route group
│   │   ├── login/
│   │   ├── register/
│   │   └── layout.tsx
│   ├── (dashboard)/              # Main app route group
│   │   ├── feed/
│   │   ├── profile/
│   │   ├── messages/
│   │   ├── friends/
│   │   └── layout.tsx
│   ├── globals.css               # Global styles
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Home page
├── components/                   # Reusable components
│   ├── ui/                       # shadcn/ui components
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   └── ...
│   ├── layout/                   # Layout components
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   └── Footer.tsx
│   ├── features/                 # Feature-specific components
│   │   ├── auth/
│   │   │   ├── LoginForm.tsx
│   │   │   └── RegisterForm.tsx
│   │   ├── posts/
│   │   │   ├── PostCard.tsx
│   │   │   ├── PostForm.tsx
│   │   │   └── PostList.tsx
│   │   ├── friends/
│   │   │   ├── FriendCard.tsx
│   │   │   └── FriendsList.tsx
│   │   └── messages/
│   │       ├── ChatWindow.tsx
│   │       └── MessageList.tsx
│   ├── common/                   # Common UI components
│   │   ├── LoadingSpinner.tsx
│   │   ├── ErrorMessage.tsx
│   │   └── ConfirmDialog.tsx
│   └── providers/                # Context providers
│       ├── QueryProvider.tsx
│       └── ThemeProvider.tsx
├── hooks/                        # Custom React hooks
│   ├── useAuth.ts               # Authentication logic
│   ├── useLocalStorage.ts       # Local storage
│   ├── useDebounce.ts           # Debouncing
│   └── api/                     # React Query API hooks
│       ├── useAuthApi.ts        # Auth mutations & queries
│       ├── usePostsApi.ts       # Posts queries & mutations
│       └── useFriendsApi.ts     # Friends queries & mutations
├── lib/                         # Utility libraries
│   ├── utils.ts                 # shadcn/ui utilities
│   ├── api.ts                   # Axios instance & HTTP methods
│   ├── validations.ts           # Zod schemas
│   └── constants.ts             # App constants
├── stores/                      # Zustand stores
│   ├── useAuthStore.ts          # Authentication state
│   ├── useUserStore.ts          # User data state
│   ├── usePostsStore.ts         # Posts state
│   └── useThemeStore.ts         # Theme preferences
├── schemas/                     # Validation schemas
│   ├── auth.schemas.ts          # Auth form schemas
│   ├── post.schemas.ts          # Post form schemas
│   └── user.schemas.ts          # User form schemas
├── utils/                       # Helper utilities
│   ├── formatters.ts            # Data formatters
│   ├── validators.ts            # Custom validators
│   └── helpers.ts               # General helpers
├── contexts/                    # React contexts (minimal usage)
│   └── AuthContext.tsx          # Only if needed beyond Zustand
└── providers/                   # Provider components
    ├── AppProviders.tsx         # Combines all providers
    └── ReactQueryProvider.tsx   # React Query setup
```

---

## 🏗️ Component Architecture

### Component Classification

#### 1. **UI Components** (`components/ui/`)
- **Purpose**: Basic building blocks from shadcn/ui
- **Examples**: Button, Input, Select, Dialog
- **Rules**:
  - Never modify directly (regenerate from shadcn)
  - Use as building blocks for feature components
  - Forward refs for form compatibility

#### 2. **Feature Components** (`components/features/`)
- **Purpose**: Business logic components
- **Examples**: LoginForm, PostCard, FriendsList
- **Rules**:
  - One component per file
  - Use TypeScript interfaces for props
  - Handle their own loading/error states
  - Use React Query for data fetching

#### 3. **Layout Components** (`components/layout/`)
- **Purpose**: Page structure and navigation
- **Examples**: Header, Sidebar, Footer
- **Rules**:
  - Responsive design by default
  - Use semantic HTML
  - Handle global state (auth, theme)

#### 4. **Common Components** (`components/common/`)
- **Purpose**: Reusable utility components
- **Examples**: LoadingSpinner, ErrorMessage
- **Rules**:
  - Generic and reusable
  - Minimal props interface
  - Good TypeScript support

### Component Best Practices

```tsx
// ✅ Good Component Structure
interface PostCardProps {
  post: Post;
  onLike?: (postId: string) => void;
  onComment?: (postId: string) => void;
  className?: string;
}

export function PostCard({ post, onLike, onComment, className }: PostCardProps) {
  const { user } = useAuthStore();
  const { data: likes, isLoading } = usePostLikes(post.id);

  return (
    <Card className={cn("p-4", className)}>
      {/* Component content */}
    </Card>
  );
}

// Export as default for lazy loading
export default PostCard;
```

---

## 🗂️ State Management Strategy

### Zustand for Client State
```typescript
// stores/useAuthStore.ts
interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  updateProfile: (data: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  login: async (credentials) => {
    // Login logic
  },
  logout: () => {
    set({ user: null, isAuthenticated: false });
  },
  updateProfile: (data) => {
    const currentUser = get().user;
    if (currentUser) {
      set({ user: { ...currentUser, ...data } });
    }
  },
}));
```

### React Query for Server State
```typescript
// hooks/api/usePostsApi.ts
export function usePosts() {
  return useQuery({
    queryKey: ['posts'],
    queryFn: async () => {
      const response = await api.get<Post[]>('/posts');
      return response.data;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

export function useCreatePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (postData: CreatePostData) => {
      const response = await api.post<Post>('/posts', postData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
  });
}
```

---

## 🌐 API Integration

### Using React Query with Simple HTTP Methods

```typescript
// lib/api.ts - Simple HTTP utilities
import { httpGet, httpPost } from '@/lib/api';

// ✅ GET request with React Query
const UserProfile: React.FC<{ userId: string }> = ({ userId }) => {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ['user', userId],
    queryFn: () => httpGet<User>(`/users/${userId}`),
    enabled: !!userId,
  });

  if (isLoading) return <LoadingSpinner />;
  if (error) return <ErrorMessage message={error.message} />;

  return <UserCard user={user} />;
};

// ✅ POST request with React Query mutation
const CreatePostForm: React.FC = () => {
  const queryClient = useQueryClient();

  const createPostMutation = useMutation({
    mutationFn: (data: PostFormData) => httpPost<Post>('/posts', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      toast.success('Post created successfully!');
    },
    onError: () => {
      toast.error('Failed to create post');
    },
  });

  const handleSubmit = (data: PostFormData) => {
    createPostMutation.mutate(data);
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form content */}
      <Button type="submit" disabled={createPostMutation.isPending}>
        {createPostMutation.isPending ? 'Creating...' : 'Create Post'}
      </Button>
    </form>
  );
};
```

### API Hook Patterns with React Query

```typescript
// hooks/api/useAuthApi.ts
import { httpPost } from '@/lib/api';
import { useMutation } from '@tanstack/react-query';

export function useLogin() {
  return useMutation({
    mutationFn: (credentials: LoginCredentials) =>
      httpPost<LoginResponse>('/auth/login', credentials),
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: (data: RegisterData) =>
      httpPost<RegisterResponse>('/auth/register', data),
  });
}

// Usage in component
const LoginForm = () => {
  const loginMutation = useLogin();
  const { login: setAuthUser } = useAuthStore();

  const handleLogin = (credentials: LoginCredentials) => {
    loginMutation.mutate(credentials, {
      onSuccess: (response) => {
        setAuthUser(response);
        router.push('/dashboard');
        toast.success('Logged in successfully!');
      },
      onError: () => {
        toast.error('Login failed');
      },
    });
  };

  return (
    <form onSubmit={form.handleSubmit(handleLogin)}>
      {/* Form fields */}
      <Button type="submit" disabled={loginMutation.isPending}>
        {loginMutation.isPending ? 'Signing in...' : 'Sign In'}
      </Button>
    </form>
  );
};
```

---

## 📝 Form Handling

### React Hook Form + Zod Integration

```typescript
// schemas/auth.schemas.ts
export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type LoginFormData = z.infer<typeof loginSchema>;

// components/features/auth/LoginForm.tsx
export function LoginForm() {
  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const { login, isLoading } = useAuthApi();

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login({ data });
      toast.success('Logged in successfully!');
    } catch (error) {
      toast.error('Login failed');
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="john@example.com" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input type="password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isLoading} className="w-full">
          {isLoading ? <Spinner className="mr-2" /> : null}
          Sign In
        </Button>
      </form>
    </Form>
  );
}
```

---

## 🎨 Styling Guidelines

### Tailwind CSS Best Practices

```tsx
// ✅ Use component variants with CVA
import { cva } from "class-variance-authority";

const buttonVariants = cva(
  "inline-flex items-center justify-center rounded-md font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);
```

### CSS Custom Properties (Variables)
```css
/* globals.css */
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --card: 0 0% 100%;
  --card-foreground: 222.2 84% 4.9%;
  --popover: 0 0% 100%;
  --popover-foreground: 222.2 84% 4.9%;
  /* ... more variables */
}

.dark {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  /* ... dark mode variables */
}
```

### Component Styling Patterns

```tsx
// ✅ Use cn() utility for conditional classes
import { cn } from "@/lib/utils";

interface CardProps {
  variant?: 'default' | 'outlined' | 'elevated';
  children: React.ReactNode;
  className?: string;
}

export function Card({ variant = 'default', children, className }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border bg-card text-card-foreground shadow-sm",
        {
          'border-border': variant === 'outlined',
          'shadow-lg': variant === 'elevated',
        },
        className
      )}
    >
      {children}
    </div>
  );
}
```

---

## ✨ Best Practices

### 1. **File Naming**
- Components: `PascalCase.tsx` (e.g., `UserProfile.tsx`)
- Hooks: `camelCase.ts` (e.g., `useAuthApi.ts`)
- Utils: `camelCase.ts` (e.g., `formatDate.ts`)
- Constants: `UPPER_SNAKE_CASE` (e.g., `API_ENDPOINTS`)

### 2. **Import Organization**
```tsx
// 1. React imports
import React, { useState, useEffect } from 'react';

// 2. Third-party libraries
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';

// 3. Internal imports (absolute paths)
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/useAuthStore';
import { User } from '@app/common/interfaces/user.interface';

// 4. Relative imports
import './component.css';
```

### 3. **Error Boundaries**
```tsx
// components/common/ErrorBoundary.tsx
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <h2 className="text-lg font-semibold">Something went wrong</h2>
            <Button
              onClick={() => this.setState({ hasError: false })}
              className="mt-4"
            >
              Try again
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### 4. **Loading States**
```tsx
// ✅ Consistent loading patterns
const UsersList = () => {
  const { data: users, isLoading, error } = useUsers();

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <UserCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error.message} />;
  }

  return (
    <div className="space-y-4">
      {users?.map((user) => (
        <UserCard key={user.id} user={user} />
      ))}
    </div>
  );
};
```

### 5. **Environment Variables**
```typescript
// lib/env.ts
import { z } from 'zod';

const envSchema = z.object({
  NEXT_PUBLIC_API_URL: z.string().url(),
  NEXT_PUBLIC_APP_ENV: z.enum(['development', 'staging', 'production']),
});

export const env = envSchema.parse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
});
```

---

## ⚡ Performance Optimization

### 1. **Code Splitting**
```tsx
// Use dynamic imports for route components
const UserProfile = dynamic(() => import('@/components/features/users/UserProfile'), {
  loading: () => <UserProfileSkeleton />,
});

// Lazy load heavy components
const ChatWindow = lazy(() => import('@/components/features/messages/ChatWindow'));
```

### 2. **Image Optimization**
```tsx
import Image from 'next/image';

// ✅ Always use Next.js Image component
<Image
  src={user.avatar}
  alt={`${user.name}'s avatar`}
  width={40}
  height={40}
  className="rounded-full"
  priority={isAboveFold} // Only for above-the-fold images
/>
```

### 3. **React Query Optimization**
```typescript
// Prefetch critical data
export function prefetchUserData(queryClient: QueryClient, userId: string) {
  return queryClient.prefetchQuery({
    queryKey: ['user', userId],
    queryFn: () => fetchUser(userId),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// Use optimistic updates
export function useUpdateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateUser,
    onMutate: async (newUserData) => {
      await queryClient.cancelQueries({ queryKey: ['user', newUserData.id] });

      const previousUser = queryClient.getQueryData(['user', newUserData.id]);

      queryClient.setQueryData(['user', newUserData.id], (old: User) => ({
        ...old,
        ...newUserData,
      }));

      return { previousUser };
    },
    onError: (err, newUserData, context) => {
      queryClient.setQueryData(
        ['user', newUserData.id],
        context?.previousUser
      );
    },
    onSettled: (data, error, variables) => {
      queryClient.invalidateQueries({ queryKey: ['user', variables.id] });
    },
  });
}
```

---

## 🚀 Development Workflow

### 1. **Starting Development**
```bash
# Install dependencies
pnpm install

# Start development server
pnpm dev

# Or with Docker
docker-compose -f docker-compose.dev.yml up frontend
```

### 2. **Creating New Features**
1. Create component in appropriate feature folder
2. Add TypeScript interfaces
3. Create associated hooks if needed
4. Write Zod schemas for forms
5. Add to Storybook (if applicable)
6. Write tests

### 3. **Adding shadcn Components**
```bash
# Add new UI components
npx shadcn@latest add dialog
npx shadcn@latest add form
npx shadcn@latest add table
```

### 4. **Code Quality**
```bash
# Type checking
pnpm type-check

# Linting
pnpm lint

# Testing
pnpm test
```

---

## 📚 Social Media App Features

### Core Features to Implement

1. **Authentication & Authorization**
   - Login/Register forms
   - Password reset
   - Email verification
   - Role-based access

2. **User Profiles**
   - Profile viewing/editing
   - Avatar upload
   - Privacy settings
   - Activity timeline

3. **Posts & Feed**
   - Create/edit posts
   - Image/video uploads
   - Like/comment system
   - Real-time feed updates

4. **Friends & Connections**
   - Send/accept friend requests
   - Friends list management
   - Mutual friends
   - Friend suggestions

5. **Messaging**
   - Private messaging
   - Group chats
   - Real-time messaging
   - Message history

6. **Notifications**
   - Real-time notifications
   - Notification preferences
   - Push notifications

### Feature Development Priority
1. **Phase 1**: Authentication + Basic Profile
2. **Phase 2**: Posts + Feed + Friends
3. **Phase 3**: Messaging + Notifications
4. **Phase 4**: Advanced features

---

## 🔍 Debugging & Troubleshooting

### Common Issues

1. **Hydration Errors**
   ```tsx
   // ✅ Use dynamic import for client-only components
   const ClientOnlyComponent = dynamic(() => import('./ClientComponent'), {
     ssr: false,
   });
   ```

2. **Type Errors**
   ```typescript
   // ✅ Always define interfaces for props and API responses
   interface ApiResponse<T> {
     data: T;
     message?: string;
     success: boolean;
   }
   ```

3. **Performance Issues**
   - Use React DevTools Profiler
   - Check bundle analyzer
   - Optimize React Query cache
   - Review component re-renders

---

## 📖 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [shadcn/ui Components](https://ui.shadcn.com/docs)
- [React Query Guide](https://tanstack.com/query/latest/docs/react/overview)
- [Zustand Documentation](https://zustand-demo.pmnd.rs/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)

---

**Happy Coding! 🎉**

> Remember: This is a living document. Update it as we add new patterns and practices to our social media app!
