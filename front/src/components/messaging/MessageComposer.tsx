'use client';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import type { MediaPreview, MessageComposerProps } from '@/types/messaging';
import { MessageTypeDto } from '@app/common/client';
import {
  ImageIcon,
  PaperclipIcon,
  SendIcon,
  SmileIcon,
  VideoIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { EmojiPicker } from './EmojiPicker';
import { MediaPreview as MediaPreviewComponent } from './MediaPreview';

// Simple UUID generator for client-side use
const generateId = () => Math.random().toString(36).substring(2) + Date.now().toString(36);

/**
 * Message composer component for sending messages
 * Mobile-first design with attachment support
 */
export function MessageComposer({
  onSendMessage,
  onTypingStart,
  onTypingStop,
  placeholder = "Type a message...",
  disabled = false,
  className,
}: MessageComposerProps) {
  const t = useTranslations('messaging');
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [mediaPreview, setMediaPreview] = useState<MediaPreview[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  // Auto-resize textarea
  const autoResize = useCallback(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      const maxHeight = 160; // ~10 lines on mobile, ~8 lines on desktop
      textareaRef.current.style.height = Math.min(scrollHeight, maxHeight) + 'px';
    }
  }, []);

  // Auto-resize when message changes
  useEffect(() => {
    autoResize();
  }, [message, autoResize]);

  // Removed excessive logging to prevent spam

  // Handle typing indicators
  const handleTypingStart = useCallback(() => {
    if (!isTyping) {
      setIsTyping(true);
      onTypingStart?.();
    }

    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    // Set new timeout to stop typing after 3 seconds of inactivity
    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      onTypingStop?.();
    }, 3000);
  }, [isTyping, onTypingStart, onTypingStop]);

  const handleTypingStop = useCallback(() => {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    setIsTyping(false);
    onTypingStop?.();
  }, [onTypingStop]);

  // Handle input change
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessage(value);

    if (value.trim()) {
      handleTypingStart();
    } else {
      handleTypingStop();
    }
  }, [handleTypingStart, handleTypingStop]);

  // Get media type based on files
  const getMessageType = useCallback((files: File[]): MessageTypeDto => {
    if (files.length === 0) return MessageTypeDto.TEXT;

    const firstFile = files[0];
    if (firstFile.type.startsWith('image/')) return MessageTypeDto.IMAGE;
    if (firstFile.type.startsWith('video/')) return MessageTypeDto.VIDEO;
    if (firstFile.type.startsWith('audio/')) return MessageTypeDto.AUDIO;
    return MessageTypeDto.DOCUMENT;
  }, []);

  // Handle send message
  const handleSendMessage = useCallback(() => {
    const trimmedMessage = message.trim();
    const hasMedia = mediaPreview.length > 0;

    if (!trimmedMessage && !hasMedia) return;
    if (disabled) return;

    const mediaFiles = mediaPreview.map(preview => preview.file);
    const messageType = hasMedia ? getMessageType(mediaFiles) : MessageTypeDto.TEXT;

    onSendMessage(trimmedMessage || undefined, messageType, mediaFiles);
    setMessage('');
    setMediaPreview([]);
    handleTypingStop();

    // Focus back to textarea
    textareaRef.current?.focus();
  }, [message, mediaPreview, disabled, onSendMessage, handleTypingStop, getMessageType]);

  // Handle key press
  const handleKeyPress = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }, [handleSendMessage]);

  // Add files to preview
  const addFilesToPreview = useCallback((files: File[]) => {
    const newPreviews: MediaPreview[] = files.map(file => {
      const url = URL.createObjectURL(file);
      let type: MediaPreview['type'] = 'document';

      if (file.type.startsWith('image/')) type = 'image';
      else if (file.type.startsWith('video/')) type = 'video';
      else if (file.type.startsWith('audio/')) type = 'audio';

      return {
        id: generateId(),
        file,
        url,
        type,
        uploading: false,
        uploaded: false,
      };
    });

    setMediaPreview(prev => [...prev, ...newPreviews]);
  }, []);

  // Remove media from preview
  const removeMediaPreview = useCallback((id: string) => {
    setMediaPreview(prev => {
      const item = prev.find(p => p.id === id);
      if (item) {
        URL.revokeObjectURL(item.url); // Clean up object URL
      }
      return prev.filter(p => p.id !== id);
    });
  }, []);

  // Handle file attachment
  const handleAttachment = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // Handle image attachment
  const handleImageAttachment = useCallback(() => {
    imageInputRef.current?.click();
  }, []);

  // Handle video attachment
  const handleVideoAttachment = useCallback(() => {
    videoInputRef.current?.click();
  }, []);

  // Handle file input change
  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      addFilesToPreview(files);
    }
    // Reset input value to allow selecting the same file again
    e.target.value = '';
  }, [addFilesToPreview]);

  // Handle emoji selection
  const handleEmojiSelect = useCallback((emoji: string) => {
    if (!textareaRef.current) return;

    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentValue = message;

    // Insert emoji at cursor position
    const newValue = currentValue.slice(0, start) + emoji + currentValue.slice(end);
    setMessage(newValue);

    // Restore cursor position after emoji
    setTimeout(() => {
      const newCursorPos = start + emoji.length;
      textarea.setSelectionRange(newCursorPos, newCursorPos);
      textarea.focus();
    }, 0);

    // Trigger typing indicator if message becomes non-empty
    if (newValue.trim() && !message.trim()) {
      handleTypingStart();
    }
  }, [message, handleTypingStart]);

  return (
    <div className={cn('bg-gradient-to-r from-purple-50/80 via-violet-50/70 to-indigo-50/80 dark:from-purple-900/30 dark:via-violet-900/20 dark:to-indigo-900/30 backdrop-blur-xl border-t border-purple-200/40 dark:border-purple-800/30 message-composer shadow-lg', className)}>
      {/* Media preview */}
      <MediaPreviewComponent
        media={mediaPreview}
        onRemove={removeMediaPreview}
      />

      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="*/*"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        multiple
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Composer input area */}
      <div
        className={cn(
          'flex items-end gap-2 p-3',
          'min-h-[68px]' // Ensure minimum touch-friendly height
        )}
      >
      {/* Attachment button - mobile */}
      <Button
        variant="ghost"
        size="sm"
        onClick={handleAttachment}
        disabled={disabled}
        className="sm:hidden h-10 w-10 p-0 rounded-full text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-100/50 dark:hover:bg-purple-900/30 flex-shrink-0 active:scale-95 transition-all duration-200"
      >
        <PaperclipIcon className="h-5 w-5" />
        <span className="sr-only">{t('composer.attachFile')}</span>
      </Button>

      {/* Attachment buttons - desktop */}
      <div className="hidden sm:flex items-center gap-1 flex-shrink-0">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleImageAttachment}
          disabled={disabled}
          className="h-9 w-9 p-0 rounded-full text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-100/50 dark:hover:bg-purple-900/30 active:scale-95 transition-all duration-200"
        >
          <ImageIcon className="h-5 w-5" />
          <span className="sr-only">{t('composer.attachImage')}</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleVideoAttachment}
          disabled={disabled}
          className="h-9 w-9 p-0 rounded-full text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-100/50 dark:hover:bg-purple-900/30 active:scale-95 transition-all duration-200"
        >
          <VideoIcon className="h-5 w-5" />
          <span className="sr-only">{t('composer.attachVideo')}</span>
        </Button>
      </div>

      {/* Message input container */}
      <div className="flex-1 flex items-end gap-1 sm:gap-2 min-w-0">
        {/* Input field */}
        <div className="flex-1 relative min-w-0">
          <Textarea
            ref={textareaRef}
            value={message}
            onChange={handleInputChange}
            onKeyDown={handleKeyPress}
            placeholder={placeholder}
            disabled={disabled}
            rows={1}
            className={cn(
              'pr-12 resize-none text-sm',
              'focus-visible:ring-2 focus-visible:ring-purple-500/30 focus:border-purple-400 dark:focus:border-purple-500',
              'bg-white/80 dark:bg-gray-800/80 border-purple-200/30 dark:border-purple-800/30',
              'min-h-[48px]',
              'leading-relaxed py-3 px-4',
              'rounded-full',
              'transition-all duration-200',
              'overflow-y-auto',
              'shadow-sm'
            )}
            style={{
              wordWrap: 'break-word',
              overflowWrap: 'anywhere',
              wordBreak: 'break-word',
              hyphens: 'auto',
              height: 'auto',
              maxHeight: '160px'
            }}
          />

          {/* Emoji picker inside input */}
          <EmojiPicker onEmojiSelect={handleEmojiSelect}>
            <Button
              variant="ghost"
              size="sm"
              disabled={disabled}
              className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 p-0 rounded-full text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-100/50 dark:hover:bg-purple-900/30 active:scale-95 transition-all duration-200"
            >
              <SmileIcon className="h-4 w-4" />
              <span className="sr-only">{t('composer.addEmoji')}</span>
            </Button>
          </EmojiPicker>
        </div>

        {/* Send button */}
        <Button
          onClick={handleSendMessage}
          disabled={disabled || (!message.trim() && mediaPreview.length === 0)}
          size="sm"
          className={cn(
            'h-12 w-12 p-0 shrink-0',
            'bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-700 hover:via-violet-700 hover:to-indigo-700 hover:scale-105',
            'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100',
            'transition-all duration-300',
            'rounded-full shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40',
            'text-white',
            (message.trim() || mediaPreview.length > 0) ? 'scale-100' : 'scale-90'
          )}
        >
          <SendIcon className="h-5 w-5" />
          <span className="sr-only">{t('composer.sendMessage')}</span>
        </Button>
      </div>
      </div>
    </div>
  );
}
