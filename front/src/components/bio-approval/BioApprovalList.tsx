'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useApproveBio, usePendingBioApprovals, useRejectBio } from '@/hooks/api/useProfileApi';
import { Check, Clock, X } from 'lucide-react';
import Link from 'next/link';

export const BioApprovalList = () => {
  const { data: pendingBios, isLoading } = usePendingBioApprovals();
  const approveMutation = useApproveBio();
  const rejectMutation = useRejectBio();

  const handleApprove = (userId: string) => {
    approveMutation.mutate(userId);
  };

  const handleReject = (userId: string) => {
    rejectMutation.mutate(userId);
  };

  if (isLoading) {
    return (
      <div className='space-y-4'>
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <CardContent className='p-6'>
              <Skeleton className='h-24 w-full' />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!pendingBios || pendingBios.length === 0) {
    return (
      <Card>
        <CardContent className='p-12 text-center'>
          <Clock className='h-12 w-12 mx-auto mb-4 text-muted-foreground' />
          <p className='text-lg text-muted-foreground'>No pending bio approvals</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className='space-y-4'>
      {pendingBios.map((bio) => (
        <Card key={bio.userId} className='overflow-hidden'>
          <CardHeader className='bg-muted/50'>
            <CardTitle className='flex items-center gap-3'>
              <Link href={`/profile/${bio.nickname}`} className='flex items-center gap-3 hover:underline'>
                <Avatar>
                  <AvatarImage src={bio.profilePictureUrl} alt={bio.nickname} />
                  <AvatarFallback>{bio.nickname[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <p className='font-bold'>{bio.fullName}</p>
                  <p className='text-sm text-muted-foreground font-normal'>@{bio.nickname}</p>
                </div>
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className='p-6 space-y-4'>
            <div className='grid md:grid-cols-2 gap-4'>
              <div>
                <h3 className='font-semibold mb-2 text-sm text-muted-foreground'>Current Bio</h3>
                <div className='p-4 bg-muted/30 rounded-lg'>
                  <p className='text-sm whitespace-pre-wrap'>{bio.currentBio || 'No bio'}</p>
                </div>
              </div>
              <div>
                <h3 className='font-semibold mb-2 text-sm text-green-600 dark:text-green-400'>
                  Proposed Bio
                </h3>
                <div className='p-4 bg-green-500/10 border border-green-500/20 rounded-lg'>
                  <p className='text-sm whitespace-pre-wrap'>{bio.pendingBio}</p>
                </div>
              </div>
            </div>

            <div className='flex justify-end gap-2 pt-4 border-t'>
              <Button
                variant='outline'
                size='sm'
                onClick={() => handleReject(bio.userId)}
                disabled={rejectMutation.isPending || approveMutation.isPending}
              >
                <X className='h-4 w-4 mr-2' />
                Reject
              </Button>
              <Button
                size='sm'
                onClick={() => handleApprove(bio.userId)}
                disabled={rejectMutation.isPending || approveMutation.isPending}
              >
                <Check className='h-4 w-4 mr-2' />
                Approve
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
