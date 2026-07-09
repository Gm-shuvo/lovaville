'use client';

import { useCallback, useEffect, useState } from 'react';
import { DraggableChat } from './DraggableChat';

export interface ChatWindow {
  id: string;
  recipientId: string;
  recipientName: string;
  recipientAvatar?: string;
  isMinimized: boolean;
  position: { x: number; y: number };
  zIndex: number;
}

/**
 * Global chat manager that handles multiple draggable chat windows
 * Manages positioning, z-index, and state of all open chats
 */
export function ChatManager() {
  const [chatWindows, setChatWindows] = useState<ChatWindow[]>([]);
  const [nextZIndex, setNextZIndex] = useState(1000);

  // Calculate initial position for new chat
  const getInitialPosition = useCallback((index: number) => {
    const baseX = window.innerWidth - 400 - 20; // 400px width + 20px margin (updated for new size)
    const baseY = window.innerHeight - 600 - 20; // 600px height + 20px margin (updated for new size)

    // Offset each chat by 30px to create a cascade effect
    const offset = index * 30;

    return {
      x: Math.max(20, baseX - offset),
      y: Math.max(20, baseY - offset),
    };
  }, []);

  // Open a new chat window - exposed via global manager
  useCallback((
    recipientId: string,
    recipientName: string,
    recipientAvatar?: string
  ) => {
    // Check if chat already exists
    const existingChat = chatWindows.find(chat => chat.recipientId === recipientId);

    if (existingChat) {
      // Bring existing chat to front and unminimize
      setChatWindows(prev =>
        prev.map(chat =>
          chat.id === existingChat.id
            ? { ...chat, isMinimized: false, zIndex: nextZIndex }
            : chat
        )
      );
      setNextZIndex(prev => prev + 1);
      return;
    }

    // Create new chat window
    const newChat: ChatWindow = {
      id: `chat-${recipientId}-${Date.now()}`,
      recipientId,
      recipientName,
      recipientAvatar,
      isMinimized: false,
      position: getInitialPosition(chatWindows.length),
      zIndex: nextZIndex,
    };

    setChatWindows(prev => [...prev, newChat]);
    setNextZIndex(prev => prev + 1);
  }, [chatWindows, nextZIndex, getInitialPosition]);

  // Close a chat window
  const closeChat = useCallback((chatId: string) => {
    setChatWindows(prev => prev.filter(chat => chat.id !== chatId));
  }, []);

  // Minimize/maximize a chat window
  const toggleMinimize = useCallback((chatId: string) => {
    setChatWindows(prev =>
      prev.map(chat =>
        chat.id === chatId
          ? { ...chat, isMinimized: !chat.isMinimized }
          : chat
      )
    );
  }, []);

  // Bring chat to front when clicked - not currently used but available for future
  useCallback((chatId: string) => {
    setChatWindows(prev =>
      prev.map(chat =>
        chat.id === chatId
          ? { ...chat, zIndex: nextZIndex }
          : chat
      )
    );
    setNextZIndex(prev => prev + 1);
  }, [nextZIndex]);

  // Update chat position - not currently used but available for future
  useCallback((chatId: string, position: { x: number; y: number }) => {
    setChatWindows(prev =>
      prev.map(chat =>
        chat.id === chatId
          ? { ...chat, position }
          : chat
      )
    );
  }, []);

  return (
    <>
      {chatWindows.map((chat) => (
        <DraggableChat
          key={chat.id}
          recipientId={chat.recipientId}
          recipientName={chat.recipientName}
          recipientAvatar={chat.recipientAvatar}
          onClose={() => closeChat(chat.id)}
          onMinimize={() => toggleMinimize(chat.id)}
          isMinimized={chat.isMinimized}
          initialPosition={chat.position}
          zIndex={chat.zIndex}
        />
      ))}
    </>
  );
}

// Global chat manager instance and hook
let globalChatManager: {
  openChat: (recipientId: string, recipientName: string, recipientAvatar?: string) => void;
} | null = null;

export function setChatManager(manager: typeof globalChatManager) {
  globalChatManager = manager;
}

export function useChatManager() {
  return {
    openChat: (recipientId: string, recipientName: string, recipientAvatar?: string) => {
      if (globalChatManager) {
        globalChatManager.openChat(recipientId, recipientName, recipientAvatar);
      } else {
        console.warn('Chat manager not initialized');
      }
    },
  };
}

// Provider component to initialize the chat manager
interface ChatManagerProviderProps {
  children: React.ReactNode;
}

export function ChatManagerProvider({ children }: ChatManagerProviderProps) {
  const [chatWindows, setChatWindows] = useState<ChatWindow[]>([]);
  const [nextZIndex, setNextZIndex] = useState(1000);

  const getInitialPosition = useCallback((index: number) => {
    const baseX = window.innerWidth - 400 - 20; // Updated for new size
    const baseY = window.innerHeight - 600 - 20; // Updated for new size
    const offset = index * 30;

    return {
      x: Math.max(20, baseX - offset),
      y: Math.max(20, baseY - offset),
    };
  }, []);

  const openChat = useCallback((
    recipientId: string,
    recipientName: string,
    recipientAvatar?: string
  ) => {
    const existingChat = chatWindows.find(chat => chat.recipientId === recipientId);

    if (existingChat) {
      setChatWindows(prev =>
        prev.map(chat =>
          chat.id === existingChat.id
            ? { ...chat, isMinimized: false, zIndex: nextZIndex }
            : chat
        )
      );
      setNextZIndex(prev => prev + 1);
      return;
    }

    const newChat: ChatWindow = {
      id: `chat-${recipientId}-${Date.now()}`,
      recipientId,
      recipientName,
      recipientAvatar,
      isMinimized: false,
      position: getInitialPosition(chatWindows.length),
      zIndex: nextZIndex,
    };

    setChatWindows(prev => [...prev, newChat]);
    setNextZIndex(prev => prev + 1);
  }, [chatWindows, nextZIndex, getInitialPosition]);

  const closeChat = useCallback((chatId: string) => {
    setChatWindows(prev => prev.filter(chat => chat.id !== chatId));
  }, []);

  const toggleMinimize = useCallback((chatId: string) => {
    setChatWindows(prev =>
      prev.map(chat =>
        chat.id === chatId
          ? { ...chat, isMinimized: !chat.isMinimized }
          : chat
      )
    );
  }, []);

  // Set global chat manager on mount
  useEffect(() => {
    setChatManager({ openChat });
  }, [openChat]);

  return (
    <>
      {children}
      {chatWindows.map((chat) => (
        <DraggableChat
          key={chat.id}
          recipientId={chat.recipientId}
          recipientName={chat.recipientName}
          recipientAvatar={chat.recipientAvatar}
          onClose={() => closeChat(chat.id)}
          onMinimize={() => toggleMinimize(chat.id)}
          isMinimized={chat.isMinimized}
          initialPosition={chat.position}
          zIndex={chat.zIndex}
        />
      ))}
    </>
  );
}
