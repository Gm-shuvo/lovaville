'use client';

import { MessagingDropdown } from '@/components/messaging/MessagingDropdown';
import { NotificationBell } from '@/components/notifications';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { ThemeSwitcher } from '@/components/ui/theme-switcher';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { useSearchUsers } from '@/hooks/api/useUserApi';
import { ConnectionStatus, OnlineFriendsCount } from '@/providers/SocketProvider';
import { Search, X } from 'lucide-react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

function SearchDropdown() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const shouldSearch = searchQuery.trim().length >= 2;
  const { data: searchResults = [], isLoading } = useSearchUsers(
    {
      query: searchQuery.trim(),
      limit: 5,
    },
    shouldSearch && isOpen
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setIsFocused(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (value: string) => {
    setSearchQuery(value);
    setIsOpen(value.trim().length >= 2);
  };

  const handleInputFocus = () => {
    setIsFocused(true);
    if (searchQuery.trim().length >= 2) {
      setIsOpen(true);
    }
  };

  const handleUserSelect = (userSlug: string) => {
    setIsOpen(false);
    setSearchQuery('');
    setIsFocused(false);
    router.push(`/profile/${userSlug}`);
  };

  const handleSearchAll = () => {
    if (searchQuery.trim()) {
      setIsOpen(false);
      setIsFocused(false);
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const clearSearch = () => {
    setSearchQuery('');
    setIsOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div ref={searchRef} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          placeholder="Search people..."
          value={searchQuery}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={handleInputFocus}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && searchQuery.trim()) {
              handleSearchAll();
            }
            if (e.key === 'Escape') {
              setIsOpen(false);
              setIsFocused(false);
              inputRef.current?.blur();
            }
          }}
          className={`pl-10 pr-10 h-10 bg-muted/50 border-border/50 w-full transition-colors ${
            isFocused ? 'bg-background border-primary/50' : ''
          }`}
        />
        {searchQuery && (
          <Button
            variant="ghost"
            size="sm"
            onClick={clearSearch}
            className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8 p-0 hover:bg-muted/80"
          >
            <X className="h-3 w-3" />
          </Button>
        )}
      </div>

      {/* Search Results Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 rounded-2xl shadow-2xl shadow-purple-500/10 z-50 max-h-80 overflow-hidden">
          {isLoading && (
            <div className="p-6 text-center">
              <div className="flex flex-col items-center justify-center space-y-3">
                <div className="w-8 h-8 border-3 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm text-purple-600 dark:text-purple-400 font-medium">Searching...</span>
              </div>
            </div>
          )}

          {!isLoading && searchResults.length === 0 && shouldSearch && (
            <div className="p-6 text-center">
              <div className="flex flex-col items-center space-y-3">
                <div className="p-3 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-full">
                  <Search className="h-6 w-6 text-purple-500 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mb-1">No users found</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleSearchAll}
                    className="mt-2 text-xs text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50"
                  >
                    Search all results
                  </Button>
                </div>
              </div>
            </div>
          )}

          {!isLoading && searchResults.length > 0 && (
            <>
              <div className="py-1 divide-y divide-purple-100 dark:divide-purple-900/30">
                {searchResults.map((user) => {
                  const userInitials = user.nickname?.charAt(0).toUpperCase() ?? user.email?.charAt(0).toUpperCase() ?? '?';
                  const userName = user.nickname ?? user.email?.split('@')[0] ?? 'Unknown';

                  return (
                    <button
                      key={user.id}
                      onClick={() => handleUserSelect(user.slug)}
                      className="w-full px-4 py-3 flex items-center space-x-3 hover:bg-purple-50/50 dark:hover:bg-purple-900/20 transition-colors text-left"
                    >
                      <Avatar className="h-9 w-9 ring-2 ring-purple-200 dark:ring-purple-800">
                        <AvatarImage src={undefined} alt={userName} />
                        <AvatarFallback className="text-xs font-semibold bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900 dark:to-indigo-900 text-purple-700 dark:text-purple-300">
                          {userInitials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                          {userName}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {searchResults.length === 5 && (
                <div className="border-t border-purple-200/50 dark:border-purple-800/50 bg-purple-50/30 dark:bg-purple-950/30 p-2">
                  <Button
                    variant="ghost"
                    onClick={handleSearchAll}
                    className="w-full py-2 text-sm font-medium text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 rounded-lg"
                  >
                    See all results for &quot;{searchQuery}&quot;
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const { open } = useSidebar();

  return (
    <header className="flex-shrink-0 sticky top-0 z-40 bg-background/95 backdrop-blur-sm border-b border-border">
      <div className="flex items-center justify-between px-4 h-16">
        {/* Left side - Menu and Logo */}
        <div className="flex items-center space-x-3">
          <SidebarTrigger />

          {/* Show logo only when sidebar is closed */}
          {!open && (
            <div className="flex items-center space-x-2">
              <Image
                src='/icons/lovaville-logo.png'
                alt='Lovaville Logo'
                className='h-auto w-36 object-contain transition-transform hover:scale-105 hover:cursor-pointer drop-shadow-sm sm:w-44'
                onClick={() => window.location.href = '/'}
                priority
                width={1319}
                height={354}
              />
            </div>
          )}
        </div>

        {/* Center - Search Bar */}
        <div className="flex-1 max-w-md mx-8">
          <SearchDropdown />
        </div>

        {/* Right side - Status and Actions */}
        <div className="flex items-center space-x-4">
          {/* Socket Status */}
          {process.env.NODE_ENV === 'development' && (
          <div className="hidden md:flex items-center space-x-2">
            <ConnectionStatus />
              <OnlineFriendsCount />
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center space-x-1">
            <MessagingDropdown />
            <NotificationBell className="z-50" />
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
}
