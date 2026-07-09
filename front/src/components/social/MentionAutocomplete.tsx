'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { UserResponseDto } from '@app/common/client';
import { Check, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';

interface MentionAutocompleteProps {
  users: UserResponseDto[];
  isLoading?: boolean;
  onSelect: (user: UserResponseDto) => void;
  className?: string;
  selectedIndex?: number;
  onSelectedIndexChange?: (index: number) => void;
}

export interface MentionAutocompleteRef {
  selectCurrentItem: () => void;
  moveUp: () => void;
  moveDown: () => void;
}

export const MentionAutocomplete = forwardRef<
  MentionAutocompleteRef,
  MentionAutocompleteProps
>(
  (
    {
      users,
      isLoading,
      onSelect,
      className = '',
      selectedIndex = 0,
      onSelectedIndexChange,
    },
    ref,
  ) => {
    const t = useTranslations('social.mentions');
    const [internalSelectedIndex, setInternalSelectedIndex] = useState(0);
    const currentSelectedIndex = selectedIndex ?? internalSelectedIndex;

    // Reset selection when users change
    useEffect(() => {
      if (users.length > 0 && currentSelectedIndex >= users.length) {
        const newIndex = 0;
        setInternalSelectedIndex(newIndex);
        onSelectedIndexChange?.(newIndex);
      }
    }, [users.length, currentSelectedIndex, onSelectedIndexChange]);

    useImperativeHandle(ref, () => ({
      selectCurrentItem: () => {
        if (
          users.length > 0 &&
          currentSelectedIndex >= 0 &&
          currentSelectedIndex < users.length
        ) {
          onSelect(users[currentSelectedIndex]);
        }
      },
      moveUp: () => {
        const newIndex =
          currentSelectedIndex > 0
            ? currentSelectedIndex - 1
            : users.length - 1;
        setInternalSelectedIndex(newIndex);
        onSelectedIndexChange?.(newIndex);
      },
      moveDown: () => {
        const newIndex =
          currentSelectedIndex < users.length - 1
            ? currentSelectedIndex + 1
            : 0;
        setInternalSelectedIndex(newIndex);
        onSelectedIndexChange?.(newIndex);
      },
    }));

    if (!users.length && !isLoading) {
      return null;
    }

    return (
      <div
        className={cn(
          'absolute z-50 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm border border-purple-200/50 dark:border-gray-700 rounded-lg shadow-lg',
          'max-h-60 overflow-y-auto w-72',
          className,
        )}
      >
        {isLoading && (
          <div className='flex items-center justify-center p-4'>
            <Loader2 className='h-4 w-4 animate-spin text-muted-foreground' />
            <span className='ml-2 text-sm text-muted-foreground'>
              {t('searchingUsers')}
            </span>
          </div>
        )}

        {users.length > 0 && (
          <div className='p-1'>
            {users.map((user, index) => {
              const isSelected = index === currentSelectedIndex;
              const initials = user.nickname?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || 'U';
              const fullName = user.nickname || user.email?.split('@')[0] || t('unknownUser');

              return (
                <Button
                  key={user.id}
                  variant='ghost'
                  className={cn(
                    'w-full justify-start p-2 h-auto',
                    isSelected && 'bg-purple-50 dark:bg-gray-800 text-purple-700 dark:text-purple-400',
                  )}
                  onClick={() => onSelect(user)}
                  onMouseEnter={() => {
                    setInternalSelectedIndex(index);
                    onSelectedIndexChange?.(index);
                  }}
                >
                  <div className='flex items-center space-x-3 w-full'>
                    <Avatar className='h-8 w-8'>
                      <AvatarImage
                        src={user.profile?.profilePictureUrl}
                        alt={fullName}
                      />
                      <AvatarFallback className='text-xs font-medium bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-gray-800 dark:to-gray-700 text-purple-700 dark:text-purple-400'>
                        {initials}
                      </AvatarFallback>
                    </Avatar>

                    <div className='flex-1 text-left overflow-hidden'>
                      <div className='font-medium text-sm truncate'>
                        {fullName}
                      </div>
                      {/* <div className='text-xs text-muted-foreground truncate'>
                        {user.email}
                      </div> */}
                    </div>

                    {isSelected && <Check className='h-4 w-4 text-purple-600 dark:text-purple-400' />}
                  </div>
                </Button>
              );
            })}
          </div>
        )}

        {!isLoading && users.length === 0 && (
          <div className='p-4 text-center text-sm text-muted-foreground'>
            {t('noUsersFound')}
          </div>
        )}
      </div>
    );
  },
);

MentionAutocomplete.displayName = 'MentionAutocomplete';
