'use client';

import { useSearchUsers } from '@/hooks/api/useUserApi';
import { useDebounce } from '@/hooks/useDebounce';
import type { UserResponseDto } from '@app/common/client';
import { Search, UserPlus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

interface TaggedUser {
  id: string;
  nickname?: string;
  email?: string;
  profilePictureUrl?: string;
}

interface TaggedUserPickerProps {
  selectedUsers: TaggedUser[];
  onUsersChange: (users: TaggedUser[]) => void;
  maxUsers?: number;
  placeholder?: string;
  className?: string;
}

export function TaggedUserPicker({
  selectedUsers,
  onUsersChange,
  maxUsers = 20,
  placeholder,
  className = '',
}: TaggedUserPickerProps) {
  const t = useTranslations('social.tagPicker');
  const [searchQuery, setSearchQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 300);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Search users with debounced query
  const { data: searchResults = [], isLoading } = useSearchUsers(
    { query: debouncedSearch, limit: 10 },
    isOpen && debouncedSearch.length > 0,
  );

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const canAddMore = selectedUsers.length < maxUsers;

  // Filter out already selected users
  const availableUsers = searchResults.filter(
    (user) => !selectedUsers.some((selected) => selected.id === user.id),
  );

  const handleSelectUser = (user: UserResponseDto) => {
    if (!canAddMore) return;

    const newUser: TaggedUser = {
      id: user.id,
      nickname: user.nickname,
      email: user.email,
      profilePictureUrl: user.profile?.profilePictureUrl,
    };

    onUsersChange([...selectedUsers, newUser]);
    setSearchQuery('');
    setIsOpen(false);
  };

  const handleRemoveUser = (userId: string) => {
    onUsersChange(selectedUsers.filter((user) => user.id !== userId));
  };

  return (
    <div className={`space-y-2 ${className}`} ref={wrapperRef}>
      {/* Search input */}
      <div className="relative">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-400 dark:text-purple-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsOpen(true);
            }}
            onFocus={() => setIsOpen(true)}
            placeholder={canAddMore ? (placeholder || t('placeholder')) : t('maxReached', { max: maxUsers })}
            disabled={!canAddMore}
            className="w-full rounded-lg border border-purple-200 dark:border-purple-800/50 bg-white dark:bg-gray-800 py-2 pl-10 pr-4 text-sm transition-colors placeholder:text-gray-400 dark:placeholder:text-gray-500 focus:border-purple-500 dark:focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-800/50 disabled:cursor-not-allowed disabled:bg-purple-50/30 dark:disabled:bg-purple-950/20"
          />
        </div>

        {/* Search results dropdown */}
        {isOpen && searchQuery.length > 0 && (
          <div className="absolute z-10 mt-1 w-full rounded-lg border border-purple-200/50 dark:border-purple-800/50 bg-white/95 dark:bg-gray-800/95 backdrop-blur-sm shadow-lg">
            {isLoading ? (
              <div className="p-3 text-center text-sm text-muted-foreground">{t('searching')}</div>
            ) : availableUsers.length > 0 ? (
              <div className="max-h-60 overflow-y-auto">
                {availableUsers.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => handleSelectUser(user)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-purple-50 dark:hover:bg-purple-950/30"
                  >
                    {user.profile?.profilePictureUrl ? (
                      <Image
                        src={user.profile.profilePictureUrl}
                        alt={user.nickname ?? user.email?.split('@')[0] ?? 'User'}
                        width={32}
                        height={32}
                        className="h-8 w-8 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 text-sm font-semibold text-purple-700 dark:text-purple-300">
                        {(user.nickname ?? user.email ?? 'U')[0].toUpperCase()}
                      </div>
                    )}
                    <div className="flex-1 overflow-hidden">
                      <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
                        {user.nickname ?? user.email?.split('@')[0] ?? t('user')}
                      </p>
                    </div>
                    <UserPlus className="h-4 w-4 text-purple-400 dark:text-purple-500" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-3 text-center text-sm text-muted-foreground">{t('noUsersFound')}</div>
            )}
          </div>
        )}
      </div>

      {/* Selected users */}
      {selectedUsers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedUsers.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-2 rounded-full bg-purple-50/50 dark:bg-purple-950/30 border border-purple-200/40 dark:border-purple-800/40 px-3 py-1.5 text-sm"
            >
              {user.profilePictureUrl ? (
                <Image
                  src={user.profilePictureUrl}
                  alt={user.nickname ?? user.email?.split('@')[0] ?? t('user')}
                  width={20}
                  height={20}
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 text-xs font-semibold text-purple-700 dark:text-purple-300">
                  {(user.nickname ?? user.email ?? 'U')[0].toUpperCase()}
                </div>
              )}
              <span className="font-medium text-purple-700 dark:text-purple-300">
                {user.nickname ?? user.email?.split('@')[0] ?? t('user')}
              </span>
              <button
                type="button"
                onClick={() => handleRemoveUser(user.id)}
                className="rounded-full p-0.5 transition-colors hover:bg-purple-100 dark:hover:bg-purple-950/50"
                aria-label={t('remove', { name: user.nickname ?? user.email?.split('@')[0] ?? t('user') })}
              >
                <X className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Counter */}
      {selectedUsers.length > 0 && (
        <p className="text-xs text-muted-foreground">
          {t('counter', { count: selectedUsers.length, max: maxUsers })}
        </p>
      )}
    </div>
  );
}
