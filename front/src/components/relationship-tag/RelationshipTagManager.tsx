'use client';

import { useRelationshipTagApi } from '@/hooks/api/useRelationshipTagApi';
import { useSearchUsers } from '@/hooks/api/useUserApi';
import { useDebounce } from '@/hooks/useDebounce';
import type { UserResponseDto } from '@app/common/client';
import { Heart, Loader2, Search } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

interface RelationshipTagManagerProps {
  currentStatus?: string;
}

export const RelationshipTagManager = ({ currentStatus }: RelationshipTagManagerProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 300);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const { useApprovedTag, useMyPendingTag, createTag, deleteTag } = useRelationshipTagApi();
  const { data: approvedTag, isLoading } = useApprovedTag();
  const { data: myPendingTag } = useMyPendingTag();
  const createMutation = createTag;
  const deleteMutation = deleteTag;

  // Search users with debounced query (EXACT same pattern as TaggedUserPicker)
  const { data: searchResults = [], isLoading: isSearching } = useSearchUsers(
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

  // Only show if user is in a relationship (couple, open relationship, or polyamorous)
  const isInRelationship =
    currentStatus === 'COUPLE_MARRIED' ||
    currentStatus === 'OPEN_RELATIONSHIP' ||
    currentStatus === 'POLYAMOROUS';

  if (!isInRelationship) {
    return null;
  }

  const handleSelectUser = async (user: UserResponseDto) => {
    try {
      await createMutation.mutateAsync({ partnerUserId: user.id });
      setSearchQuery('');
      setIsOpen(false);
    } catch (error) {
      console.error('Failed to create tag:', error);
    }
  };

  const handleRemoveTag = async () => {
    const tagId = myPendingTag?.id ?? approvedTag?.id;
    if (!tagId) return;
    try {
      await deleteMutation.mutateAsync(tagId);
    } catch (error) {
      console.error('Failed to remove tag:', error);
    }
  };

  return (
    <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2">
        <Heart className="h-5 w-5 text-pink-500" />
        <h3 className="text-base font-semibold text-gray-900">Relationship Partner</h3>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-gray-400" />
        </div>
      ) : myPendingTag ? (
        <div className="flex items-center justify-between rounded-lg bg-yellow-50 p-3 border border-yellow-200">
          <div className="flex items-center gap-3">
            {myPendingTag.partner?.profile?.profilePictureUrl ? (
              <Image
                src={myPendingTag.partner.profile.profilePictureUrl}
                alt={myPendingTag.partner.nickname}
                width={40}
                height={40}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 text-lg font-semibold text-white">
                {(myPendingTag.partner?.nickname ?? 'P')[0].toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-gray-900">
                {myPendingTag.partner?.nickname ?? 'Partner'}{' '}
                <span className="font-normal text-gray-600">- Waiting for approval</span>
              </p>
              <p className="text-xs text-gray-600">
                They will be notified to approve the tag
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRemoveTag}
            disabled={deleteMutation.isPending}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-yellow-700 transition-colors hover:bg-yellow-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleteMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Cancel'
            )}
          </button>
        </div>
      ) : approvedTag ? (
        <div className="flex items-center justify-between rounded-lg bg-pink-50 p-3">
          <div className="flex items-center gap-3">
            {approvedTag.partner?.profile?.profilePictureUrl ? (
              <Image
                src={approvedTag.partner.profile.profilePictureUrl}
                alt={approvedTag.partner.nickname}
                width={40}
                height={40}
                className="h-10 w-10 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-lg font-semibold text-white">
                {(approvedTag.partner?.nickname ?? 'P')[0].toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-gray-900">
                {approvedTag.partner?.nickname ?? 'Partner'}
              </p>
              <p className="text-xs text-gray-600">Relationship partner</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRemoveTag}
            disabled={deleteMutation.isPending}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-pink-700 transition-colors hover:bg-pink-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleteMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              'Remove'
            )}
          </button>
        </div>
      ) : createMutation.isPending ? (
        <div className="flex items-center justify-center rounded-lg bg-pink-50 p-4">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-pink-500" />
          <p className="text-sm text-gray-700">Sending request...</p>
        </div>
      ) : (
        <div className="space-y-2" ref={wrapperRef}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              placeholder="Search for your partner..."
              className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-4 text-sm transition-colors placeholder:text-gray-400 focus:border-pink-500 focus:outline-none focus:ring-2 focus:ring-pink-500/20"
            />
          </div>

          {/* Search results dropdown */}
          {isOpen && searchQuery.length > 0 && (
            <div className="absolute z-10 mt-1 w-full rounded-lg border border-gray-200 bg-white shadow-lg">
              {isSearching ? (
                <div className="p-3 text-center text-sm text-gray-500">Searching...</div>
              ) : searchResults.length > 0 ? (
                <div className="max-h-60 overflow-y-auto">
                  {searchResults.map((user) => (
                    <button
                      key={user.id}
                      type="button"
                      onClick={() => handleSelectUser(user)}
                      disabled={createMutation.isPending}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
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
                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-sm font-semibold text-white">
                          {(user.nickname ?? user.email ?? 'U')[0].toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 overflow-hidden">
                        <p className="truncate text-sm font-medium text-gray-900">
                          {user.nickname ?? user.email?.split('@')[0] ?? 'User'}
                        </p>
                      </div>
                      <Heart className="h-4 w-4 text-pink-400" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="p-3 text-center text-sm text-gray-500">No users found</div>
              )}
            </div>
          )}

          <p className="text-xs text-gray-500">
            Tag your relationship partner. They will receive a notification to approve.
          </p>
        </div>
      )}
    </div>
  );
};
