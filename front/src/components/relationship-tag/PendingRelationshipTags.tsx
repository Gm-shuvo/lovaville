'use client';

import { Loader2, Check, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useRelationshipTagApi } from '@/hooks/api';

export const PendingRelationshipTags = () => {
  const { usePendingTags, approveTag, rejectTag } = useRelationshipTagApi();
  const { data: pendingTags, isLoading, error } = usePendingTags();

  if (isLoading) {
    return (
      <div className='flex items-center justify-center p-4'>
        <Loader2 className='h-5 w-5 animate-spin' />
      </div>
    );
  }

  // Handle error or empty data
  if (error || !pendingTags) {
    return null;
  }

  // Ensure pendingTags is an array
  const tags = Array.isArray(pendingTags) ? pendingTags : [];

  if (tags.length === 0) {
    return null;
  }

  return (
    <div className='space-y-3'>
      {tags.map((tag) => (
        <Card key={tag.id} className='border-pink-200 bg-pink-50/50'>
          <CardContent className='p-4'>
            <div className='flex items-center justify-between gap-4'>
              <div className='flex items-center gap-3'>
                {tag.partner?.profile?.profilePictureUrl ? (
                  <Image
                    src={tag.partner.profile.profilePictureUrl}
                    alt={tag.partner.nickname}
                    width={40}
                    height={40}
                    className='h-10 w-10 rounded-full object-cover'
                  />
                ) : (
                  <div className='flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-pink-400 to-rose-500 text-lg font-semibold text-white'>
                    {(tag.partner?.nickname ?? 'U')[0].toUpperCase()}
                  </div>
                )}
                <div>
                  <p className='font-medium'>Relationship Tag Request</p>
                  <p className='text-sm text-muted-foreground'>
                    {tag.partner?.slug ? (
                      <Link
                        href={`/profile/${tag.partner.slug}`}
                        className='font-semibold text-gray-900 hover:text-pink-600 hover:underline transition-all'
                      >
                        {tag.partner.nickname ?? 'Someone'}
                      </Link>
                    ) : (
                      <span className='font-semibold text-gray-900'>{tag.partner?.nickname ?? 'Someone'}</span>
                    )}{' '}
                    wants to tag you as their partner
                  </p>
                </div>
              </div>

              <div className='flex gap-2'>
                <Button
                  size='sm'
                  variant='default'
                  onClick={() => approveTag.mutate(tag.id)}
                  disabled={approveTag.isPending || rejectTag.isPending}
                >
                  {approveTag.isPending ? (
                    <Loader2 className='h-4 w-4 animate-spin' />
                  ) : (
                    <>
                      <Check className='mr-1 h-4 w-4' />
                      Accept
                    </>
                  )}
                </Button>
                <Button
                  size='sm'
                  variant='outline'
                  onClick={() => rejectTag.mutate(tag.id)}
                  disabled={approveTag.isPending || rejectTag.isPending}
                >
                  {rejectTag.isPending ? (
                    <Loader2 className='h-4 w-4 animate-spin' />
                  ) : (
                    <>
                      <X className='mr-1 h-4 w-4' />
                      Decline
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
