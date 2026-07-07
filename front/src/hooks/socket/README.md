# Socket Hooks - Social Real-time Types

## Overview

This document explains the TypeScript type improvements made to the `useSocialRealtime` hook to ensure type safety for real-time social events.

## Type Definitions

### Core Social Event Types

The following interfaces define the structure of socket event data for different social interactions:

#### `PostReactionEventData`
```typescript
interface PostReactionEventData extends BaseSocialEventData {
  postId: string;
  reactionType: ReactionTypeDto;
  authorId: string;
  previousReactionType?: ReactionTypeDto;
}
```
Used for: `POST_REACTION_ADDED`, `POST_REACTION_UPDATED`, `POST_REACTION_REMOVED`

#### `CommentReactionEventData`
```typescript
interface CommentReactionEventData extends BaseSocialEventData {
  commentId: string;
  postId: string;
  reactionType: ReactionTypeDto;
  previousReactionType?: ReactionTypeDto;
}
```
Used for: `COMMENT_REACTION_ADDED`, `COMMENT_REACTION_UPDATED`, `COMMENT_REACTION_REMOVED`

#### `PostEventData`
```typescript
interface PostEventData extends BaseSocialEventData {
  postId: string;
  authorId: string;
  content?: string;
  visibility?: string;
}
```
Used for: `POST_CREATED`, `POST_UPDATED`, `POST_DELETED`

#### `CommentEventData`
```typescript
interface CommentEventData extends BaseSocialEventData {
  commentId: string;
  postId: string;
  authorId: string;
  content?: string;
  parentCommentId?: string;
}
```
Used for: `COMMENT_CREATED`, `COMMENT_UPDATED`, `COMMENT_DELETED`

#### `SocialNotificationEventData`
```typescript
interface SocialNotificationEventData {
  notification: {
    type: NotificationType;
    data?: {
      postId?: string;
      commentId?: string;
      [key: string]: unknown;
    };
    [key: string]: unknown;
  };
}
```
Used for: `NEW_NOTIFICATION` (fallback handling)

### Return Type

#### `SocialRealtimeActions`
```typescript
interface SocialRealtimeActions {
  invalidatePost: (postId: string) => void;
  invalidateReactions: (postId: string) => void;
  invalidateComments: (postId: string) => void;
  invalidateFeed: () => void;
}
```

## Socket Event Flow

### Backend Event Emission
1. **Social Service** performs an action (e.g., add reaction)
2. Service calls `emitSocialEvent()` method
3. Event is sent to **Socket Service** via microservice pattern `SOCKET_EMIT_SOCIAL_EVENT`
4. **Socket Service** broadcasts event to connected users

### Frontend Event Handling
1. **Socket Client** receives event via socket.io
2. `useSocialRealtime` hook handles the event
3. Type-safe event handlers cast `unknown[]` to proper types
4. Query invalidation triggers UI updates

## Event Patterns

### Socket Event Constants
From `@app/microservices/patterns/socket-events.patterns.ts`:

```typescript
export const SOCIAL_EVENT_PATTERNS = {
  // Post Reaction Events
  POST_REACTION_ADDED: 'post_reaction_added',
  POST_REACTION_UPDATED: 'post_reaction_updated',
  POST_REACTION_REMOVED: 'post_reaction_removed',

  // Comment Reaction Events
  COMMENT_REACTION_ADDED: 'comment_reaction_added',
  COMMENT_REACTION_UPDATED: 'comment_reaction_updated',
  COMMENT_REACTION_REMOVED: 'comment_reaction_removed',

  // Post Events
  POST_CREATED: 'post_created',
  POST_UPDATED: 'post_updated',
  POST_DELETED: 'post_deleted',

  // Comment Events
  COMMENT_CREATED: 'comment_created',
  COMMENT_UPDATED: 'comment_updated',
  COMMENT_DELETED: 'comment_deleted',
} as const;
```

## Usage Example

```typescript
import { useSocialRealtime } from '@/hooks/socket/useSocialRealtime';
import { useSocket } from '@/hooks/socket/useSocket';

function MyComponent() {
  const socketContext = useSocket();
  const { invalidatePost, invalidateReactions, invalidateFeed } = useSocialRealtime(socketContext);

  // Manual invalidation when needed
  const handleOptimisticUpdate = (postId: string) => {
    invalidatePost(postId);
  };

  return <div>...</div>;
}
```

## Benefits of Type Safety

1. **Compile-time validation** of event data structure
2. **IntelliSense support** for event properties
3. **Refactoring safety** when changing event structures
4. **Clear documentation** of expected data formats
5. **Reduced runtime errors** from malformed event data

## Implementation Notes

- Event handlers use `(...args: unknown[])` signature to match socket.io expectations
- Data is cast to proper types using `as TypeName` assertions
- All types are exported for use in other components
- Fallback notification handling maintains backward compatibility
