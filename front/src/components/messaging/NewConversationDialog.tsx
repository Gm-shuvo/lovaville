'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useUserSearch } from '@/hooks/api/useUserSearch';
import { cn } from '@/lib/utils';
import type { UserResponseDto } from '@app/common/client';
import { MessageCircleIcon, SearchIcon, UsersIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useState } from 'react';

interface NewConversationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateDirectConversation: (recipientId: string, initialMessage?: string) => void;
  onCreateGroupConversation?: (data: {
    name: string;
    description?: string;
    memberIds: string[];
  }) => void;
}

/**
 * Dialog for creating new conversations
 * Supports both direct and group conversations with user search
 */
export function NewConversationDialog({
  open,
  onOpenChange,
  onCreateDirectConversation,
  onCreateGroupConversation,
}: NewConversationDialogProps) {
  const t = useTranslations('messaging');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<UserResponseDto[]>([]);
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');

  // Search users
  const {
    data: searchResults = [],
    isLoading: searchLoading,
  } = useUserSearch(
    {
      query: searchQuery,
      limit: 20,
    },
    searchQuery.length >= 2
  );

  // Handle user selection for direct conversation
  const handleUserSelect = useCallback((user: UserResponseDto) => {
    onCreateDirectConversation(user.id);
    onOpenChange(false);
    setSearchQuery('');
  }, [onCreateDirectConversation, onOpenChange]);

  // Handle user toggle for group conversation
  const handleUserToggle = useCallback((user: UserResponseDto) => {
    setSelectedUsers(prev => {
      const isSelected = prev.some(u => u.id === user.id);
      if (isSelected) {
        return prev.filter(u => u.id !== user.id);
      } else {
        return [...prev, user];
      }
    });
  }, []);

  // Handle create group conversation
  const handleCreateGroup = useCallback(() => {
    if (!groupName.trim() || selectedUsers.length === 0) return;

    onCreateGroupConversation?.({
      name: groupName,
      description: groupDescription || undefined,
      memberIds: selectedUsers.map(u => u.id),
    });

    // Reset form
    setGroupName('');
    setGroupDescription('');
    setSelectedUsers([]);
    setSearchQuery('');
    onOpenChange(false);
  }, [groupName, groupDescription, selectedUsers, onCreateGroupConversation, onOpenChange]);

  // Reset form when dialog closes
  const handleOpenChange = useCallback((newOpen: boolean) => {
    if (!newOpen) {
      setSearchQuery('');
      setSelectedUsers([]);
      setGroupName('');
      setGroupDescription('');
    }
    onOpenChange(newOpen);
  }, [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="w-[95vw] max-w-md sm:max-w-lg md:max-w-xl mx-auto">
        <DialogHeader>
          <DialogTitle>{t('newConversation.title')}</DialogTitle>
          <DialogDescription>
            {t('newConversation.description')}
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="direct" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-12">
            <TabsTrigger value="direct" className="flex items-center gap-2 text-sm sm:text-base">
              <MessageCircleIcon className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="hidden sm:inline">{t('newConversation.directTab')}</span>
              <span className="sm:hidden">{t('newConversation.directTabShort')}</span>
            </TabsTrigger>
            <TabsTrigger
              value="group"
              className="flex items-center gap-2 text-sm sm:text-base"
              disabled={!onCreateGroupConversation}
            >
              <UsersIcon className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="hidden sm:inline">{t('newConversation.groupTab')}</span>
              <span className="sm:hidden">{t('newConversation.groupTabShort')}</span>
            </TabsTrigger>
          </TabsList>

          {/* Direct Message Tab */}
          <TabsContent value="direct" className="space-y-4">
            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('search.userPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11 text-base"
              />
            </div>

            <ScrollArea className="h-64 sm:h-72">
              {searchLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-3 p-2">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-3/4 mb-1" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : searchResults.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-sm text-muted-foreground">
                    {searchQuery.length < 2
                      ? t('search.hint')
                      : t('empty.noUsersFound')
                    }
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  {searchResults.map((user) => {
                    const userInitials = user.nickname?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?';
                    const userName = user.nickname || user.email?.split('@')[0] || t('conversation.unknownUser');

                    return (
                    <button
                      key={user.id}
                      onClick={() => handleUserSelect(user)}
                      className="w-full flex items-center gap-3 p-3 sm:p-2 rounded-lg hover:bg-muted transition-colors touch-manipulation"
                    >
                      <Avatar className="h-11 w-11 sm:h-10 sm:w-10">
                        <AvatarImage src={user.profile?.profilePictureUrl} alt={userName} />
                        <AvatarFallback>
                          {userInitials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 text-left">
                        <div className="font-medium text-base sm:text-sm">
                          {userName}
                        </div>
                      </div>
                    </button>
                    );
                  })}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          {/* Group Chat Tab */}
          <TabsContent value="group" className="space-y-4">
            <div className="space-y-3">
              <Input
                placeholder={t('newConversation.groupName')}
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="h-11 text-base"
              />
              <Input
                placeholder={t('newConversation.groupDescription')}
                value={groupDescription}
                onChange={(e) => setGroupDescription(e.target.value)}
                className="h-11 text-base"
              />
            </div>

            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t('search.groupPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-11 text-base"
              />
            </div>

            {/* Selected users */}
            {selectedUsers.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium">
                  {t('newConversation.selected', { count: selectedUsers.length })}
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedUsers.map((user: UserResponseDto) => {
                    const userInitials = user.nickname?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?';
                    const userName = user.nickname || user.email?.split('@')[0] || t('conversation.unknownUser');

                    return (
                    <div
                      key={user.id}
                      className="flex items-center gap-2 bg-muted px-3 py-1 rounded-full text-sm"
                    >
                      <Avatar className="h-5 w-5">
                        <AvatarImage src={user.profile?.profilePictureUrl} alt={userName} />
                        <AvatarFallback className="text-xs">
                          {userInitials}
                        </AvatarFallback>
                      </Avatar>
                      <span>{userName}</span>
                      <button
                        onClick={() => handleUserToggle(user)}
                        className="ml-1 text-muted-foreground hover:text-foreground"
                      >
                        ×
                      </button>
                    </div>
                    );
                  })}
                </div>
              </div>
            )}

            <ScrollArea className="h-48 sm:h-56">
              {searchLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-3 p-2">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="h-4 w-3/4 mb-1" />
                        <Skeleton className="h-3 w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : searchResults.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-sm text-muted-foreground">
                    {searchQuery.length < 2
                      ? t('search.hint')
                      : t('empty.noUsersFound')
                    }
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  {searchResults.map((user: UserResponseDto) => {
                    const isSelected = selectedUsers.some(u => u.id === user.id);
                    const userInitials = user.nickname?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?';
                    const userName = user.nickname || user.email?.split('@')[0] || t('conversation.unknownUser');

                    return (
                      <button
                        key={user.id}
                        onClick={() => handleUserToggle(user)}
                        className={cn(
                          'w-full flex items-center gap-3 p-3 sm:p-2 rounded-lg transition-colors touch-manipulation',
                          isSelected
                            ? 'bg-primary/10 border border-primary/20'
                            : 'hover:bg-muted'
                        )}
                      >
                        <Avatar className="h-11 w-11 sm:h-10 sm:w-10">
                          <AvatarImage src={user.profile?.profilePictureUrl} alt={userName} />
                          <AvatarFallback>
                            {userInitials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 text-left">
                          <div className="font-medium text-base sm:text-sm">
                            {userName}
                          </div>
                        </div>
                        {isSelected && (
                          <div className="text-primary text-base sm:text-sm">✓</div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </ScrollArea>

            <Button
              onClick={handleCreateGroup}
              disabled={!groupName.trim() || selectedUsers.length === 0}
              className="w-full h-11 text-base touch-manipulation"
            >
              {t('newConversation.createGroup', { count: selectedUsers.length })}
            </Button>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
