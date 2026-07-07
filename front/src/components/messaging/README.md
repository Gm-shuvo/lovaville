# Enhanced Messaging System

This enhanced messaging system provides multiple ways for users to communicate, respecting user preferences and providing a seamless experience across the application.

## Features

### 1. Header Messaging Dropdown
- Shows recent conversations with unread counts
- Quick access to messages without leaving the current page
- Click on conversations to navigate to messages page

### 2. Draggable Chat Boxes
- Floating chat windows that can be dragged around the screen
- Multiple chats can be open simultaneously
- Minimizable and closable
- Perfect for quick conversations while browsing

### 3. Friend Messaging from Sidebar
- Message buttons appear on hover for friends in the right sidebar
- One-click to open draggable chat
- Respects user messaging preferences

### 4. Profile Page Integration
- Message buttons on user profiles
- Can open either draggable chat or navigate to messages page
- Checks messaging permissions before allowing interaction

## Components

### MessagingDropdown
Header dropdown showing recent conversations.
```tsx
import { MessagingDropdown } from '@/components/messaging';

<MessagingDropdown />
```

### DraggableChat
Individual draggable chat window.
```tsx
import { DraggableChat } from '@/components/messaging';

<DraggableChat
  recipientId="user-123"
  recipientName="John Doe"
  recipientAvatar="/avatar.jpg"
  onClose={() => {}}
  onMinimize={() => {}}
/>
```

### ChatManager & ChatManagerProvider
Manages multiple draggable chats globally.
```tsx
import { ChatManagerProvider, useChatManager } from '@/components/messaging';

// In your app layout
<ChatManagerProvider>
  {children}
</ChatManagerProvider>

// In any component
const { openChat } = useChatManager();
openChat("user-123", "John Doe", "/avatar.jpg");
```

### MessageButton
Versatile message button with permission checking.
```tsx
import { MessageButton, MessageButtonCompact, MessageButtonFull } from '@/components/messaging';

// Full button for profile pages
<MessageButtonFull
  userId="user-123"
  userName="John Doe"
  userAvatar="/avatar.jpg"
  openInChat={false} // Navigate to messages page
/>

// Compact button for lists
<MessageButtonCompact
  userId="user-123"
  userName="John Doe"
  userAvatar="/avatar.jpg"
/>

// Custom button
<MessageButton
  userId="user-123"
  userName="John Doe"
  userAvatar="/avatar.jpg"
  variant="outline"
  size="md"
  showIcon={true}
  showText={true}
  openInChat={true}
/>
```

## Messaging Permissions

The system respects user messaging preferences based on gender identity:

- **EVERYONE**: Anyone can message this user
- **Gender-specific options**: Only users with matching gender identity can message
  - MAN, WOMAN, TRANS_MAN, TRANS_WOMAN, NON_BINARY, GENDERFLUID, AGENDER, GENDERQUEER, TRAV_MALE_CROSS_DRESSER
- **NONE**: No one can message this user

### useMessagingPermissions Hook
```tsx
import { useMessagingPermissions } from '@/hooks/useMessagingPermissions';

const { canMessage, reason, isLoading } = useMessagingPermissions("user-123");

if (!canMessage) {
  console.log(reason); // "This user only accepts messages from friends"
}
```

## URL Parameters

The messages page supports URL parameters for direct navigation:

- `/messages?conversation=conv-123` - Open specific conversation
- `/messages?user=user-123` - Create/open conversation with specific user

## Integration Points

### 1. Header Integration
Already integrated in `Header.tsx`:
```tsx
import { MessagingDropdown } from '@/components/messaging/MessagingDropdown';

<MessagingDropdown />
```

### 2. Layout Integration
Already integrated in main layout with `ChatManagerProvider`:
```tsx
import { ChatManagerProvider } from '@/components/messaging/ChatManager';

<ChatManagerProvider>
  {/* Your app content */}
</ChatManagerProvider>
```

### 3. Friends Sidebar Integration
Already integrated in `RightSidebar.tsx`:
```tsx
import { useChatManager } from '@/components/messaging/ChatManager';

const { openChat } = useChatManager();

// On friend hover, show message button
<Button onClick={() => openChat(friend.id, friendName, friendAvatar)}>
  <MessageCircle />
</Button>
```

### 4. Profile Page Integration
Add to any profile page:
```tsx
import { MessageButtonFull } from '@/components/messaging';

<MessageButtonFull
  userId={profile.userId}
  userName={profile.name}
  userAvatar={profile.avatar}
  openInChat={false} // Navigate to messages page for profile context
/>
```

## Real-time Features

All messaging components are integrated with the existing socket system:

- **Live message updates**: New messages appear instantly
- **Typing indicators**: See when someone is typing
- **Read receipts**: Track message delivery and read status
- **Presence indicators**: See who's online
- **Multi-device sync**: Changes sync across all user devices

## Mobile Responsiveness

- **Header dropdown**: Adapts to mobile screens
- **Draggable chats**: Responsive sizing and positioning
- **Touch support**: Proper touch targets and interactions
- **Keyboard navigation**: Full accessibility support

## Performance

- **Lazy loading**: Components load only when needed
- **Efficient caching**: React Query integration
- **Optimistic updates**: Immediate UI feedback
- **Debounced typing**: Efficient typing indicator handling
- **Memory management**: Proper cleanup of event listeners and timers
