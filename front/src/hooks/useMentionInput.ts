'use client';

import { useUserSearch } from '@/hooks/api/useUserSearch';
import type { UserResponseDto } from '@app/common/client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

interface MentionMatch {
  startIndex: number;
  endIndex: number;
  query: string;
}

interface UseMentionInputProps {
  value: string;
  onChange: (value: string) => void;
  onMentionSelect?: (users: UserResponseDto[]) => void;
}

interface MentionData {
  userId: string;
  username: string; // The display name (slug converted to readable format)
  slug: string;     // The actual slug for parsing
  startIndex: number;
  endIndex: number;
}

export function useMentionInput({ value, onChange, onMentionSelect }: UseMentionInputProps) {
  const [cursorPosition, setCursorPosition] = useState(0);
  const [showMentionDropdown, setShowMentionDropdown] = useState(false);
  const [mentionMatch, setMentionMatch] = useState<MentionMatch | null>(null);
  const [selectedMentionIndex, setSelectedMentionIndex] = useState(0);
  const [mentionedUsers, setMentionedUsers] = useState<MentionData[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const mentionAutocompleteRef = useRef<{
    moveUp: () => void;
    moveDown: () => void;
    selectCurrentItem: () => void;
  } | null>(null);

  // Extract mention query for search
  const mentionQuery = mentionMatch?.query || '';

  // Search users when we have a mention query
  const { data: searchResults = [], isLoading: isSearching } = useUserSearch(
    { query: mentionQuery, limit: 10 },
    showMentionDropdown && mentionQuery.length >= 1
  );

      // Find mention pattern at cursor position
  const findMentionMatch = useCallback((text: string, position: number): MentionMatch | null => {
    // Look backwards from cursor to find @ symbol
    let startIndex = position;
    while (startIndex > 0 && text[startIndex - 1] !== '@' && text[startIndex - 1] !== ' ' && text[startIndex - 1] !== '\n') {
      startIndex--;
    }

    if (startIndex === 0 || text[startIndex - 1] !== '@') {
      return null;
    }

    // Check if this @ is at the start or preceded by whitespace (to avoid false positives in emails)
    const charBeforeAt = startIndex >= 2 ? text[startIndex - 2] : ' ';
    if (!/[\s\n]/.test(charBeforeAt) && startIndex !== 1) {
      return null;
    }

    // Found @ symbol, now find the end of the mention
    startIndex = startIndex - 1; // Include the @ symbol
    let endIndex = position;
    // Allow letters, numbers, underscore, and hyphen for slugs
    while (endIndex < text.length && /[a-zA-Z0-9_-]/.test(text[endIndex])) {
      endIndex++;
    }

    const query = text.slice(startIndex + 1, endIndex); // Exclude @ symbol from query

    // Only trigger autocomplete if query is long enough and not too long (to avoid emails)
    if (query.length === 0 || query.length > 30) {
      return null;
    }

    return {
      startIndex,
      endIndex,
      query
    };
  }, []);

  // Update mention state when cursor position or value changes
  useEffect(() => {
    const match = findMentionMatch(value, cursorPosition);
    setMentionMatch(match);
    setShowMentionDropdown(!!match && match.query.length >= 0);
    setSelectedMentionIndex(0);
  }, [value, cursorPosition, findMentionMatch]);

  // Handle cursor position updates
  const handleCursorPositionChange = useCallback(() => {
    if (textareaRef.current) {
      setCursorPosition(textareaRef.current.selectionStart || 0);
    }
  }, []);

                        // Handle mention selection
  const handleMentionSelect = useCallback((user: UserResponseDto) => {
    if (!mentionMatch) return;

    const beforeMention = value.slice(0, mentionMatch.startIndex);
    const afterMention = value.slice(mentionMatch.endIndex);

    // Use the user's slug for the mention text (no spaces, so it won't break parsing)
    const mentionText = `@${user.slug}`;

    // Convert slug to display name (replace dashes with spaces for readability)
    const displayName = user.slug.replace(/-/g, ' ');

    const newValue = beforeMention + mentionText + ' ' + afterMention;
    const newCursorPosition = beforeMention.length + mentionText.length + 1;

    // Track the mentioned user with their ID
    const newMentionData: MentionData = {
      userId: user.id,
      username: displayName, // For display purposes
      slug: user.slug,       // For parsing purposes
      startIndex: mentionMatch.startIndex,
      endIndex: mentionMatch.startIndex + mentionText.length,
    };

    setMentionedUsers(prev => {
      // Remove any existing mentions that overlap with this position
      const filtered = prev.filter(m =>
        m.endIndex <= mentionMatch.startIndex || m.startIndex >= mentionMatch.endIndex
      );
      return [...filtered, newMentionData];
    });

    // Close dropdown immediately
    setShowMentionDropdown(false);
    setMentionMatch(null);

    // Update the value
    onChange(newValue);

    // Set cursor position after the mention
    setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(newCursorPosition, newCursorPosition);
        setCursorPosition(newCursorPosition);
      }
    }, 10);

    // Notify about mention selection
    onMentionSelect?.([user]);
  }, [value, mentionMatch, onChange, onMentionSelect]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showMentionDropdown || !mentionAutocompleteRef.current) {
      return;
    }

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        mentionAutocompleteRef.current.moveUp();
        break;
      case 'ArrowDown':
        e.preventDefault();
        mentionAutocompleteRef.current.moveDown();
        break;
      case 'Enter':
      case 'Tab':
        e.preventDefault();
        mentionAutocompleteRef.current.selectCurrentItem();
        break;
      case 'Escape':
        setShowMentionDropdown(false);
        setMentionMatch(null);
        break;
    }
  }, [showMentionDropdown]);

  // Handle input changes
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
    handleCursorPositionChange();
  }, [onChange, handleCursorPositionChange]);

    // Calculate dropdown position
  const dropdownPosition = useMemo(() => {
    if (!textareaRef.current || !mentionMatch) {
      return { top: 0, left: 0 };
    }

    const textarea = textareaRef.current;

    // Simple position calculation: below the textarea with slight offset
    return {
      top: textarea.offsetHeight + 5,
      left: 0,
    };
  }, [mentionMatch]);

  // Function to get mentioned user IDs
  const getMentionedUserIds = useCallback((): string[] => {
    return mentionedUsers.map(m => m.userId);
  }, [mentionedUsers]);

  return {
    textareaRef,
    mentionAutocompleteRef,
    showMentionDropdown,
    searchResults,
    isSearching,
    selectedMentionIndex,
    dropdownPosition,
    handleInputChange,
    handleKeyDown,
    handleCursorPositionChange,
    handleMentionSelect,
    setSelectedMentionIndex,
    getMentionedUserIds,
    mentionedUsers,
  };
}
