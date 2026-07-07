'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AccessDuration,
  useAccessRequests,
  useGrantedAccesses,
  useRespondToAccessRequest,
  useRevokeAccess,
} from '@/hooks/api/usePhotoApi';
import { Check, Clock, Loader2, Lock, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { toast } from 'sonner';

const getTimeRemaining = (expiresAt: Date | string | null | undefined): string => {
  if (!expiresAt) return 'Never';

  const now = new Date();
  const expiry = new Date(expiresAt);
  const diff = expiry.getTime() - now.getTime();

  if (diff <= 0) return 'Expired';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  if (days > 0) return `${days}d ${hours}h`;
  return `${hours}h`;
};

export const AlbumAccessManager = () => {
  const t = useTranslations('profile.albumAccess');
  const { data: requests, isLoading: loadingRequests } = useAccessRequests();
  const { data: grantedAccesses, isLoading: loadingAccesses } = useGrantedAccesses();
  const respondMutation = useRespondToAccessRequest();
  const revokeMutation = useRevokeAccess();

  const [durationDialogOpen, setDurationDialogOpen] = useState(false);
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);
  const [selectedDuration, setSelectedDuration] = useState<AccessDuration>(AccessDuration.PERMANENT);

  const pendingRequests = requests?.filter((r) => r.status === 'PENDING') || [];

  const handleApproveClick = (requestId: string) => {
    setSelectedRequestId(requestId);
    setSelectedDuration(AccessDuration.PERMANENT);
    setDurationDialogOpen(true);
  };

  const handleConfirmApprove = () => {
    if (!selectedRequestId) return;

    respondMutation.mutate(
      { requestId: selectedRequestId, approved: true, duration: selectedDuration },
      {
        onSuccess: () => {
          toast.success(t('grantSuccess'));
          setDurationDialogOpen(false);
          setSelectedRequestId(null);
        },
        onError: () => {
          toast.error(t('grantFailed'));
        },
      }
    );
  };

  const handleReject = (requestId: string) => {
    respondMutation.mutate(
      { requestId, approved: false },
      {
        onSuccess: () => {
          toast.success(t('rejectSuccess'));
        },
        onError: () => {
          toast.error(t('rejectFailed'));
        },
      }
    );
  };

  const handleRevoke = (accessId: string) => {
    if (!confirm(t('revokeConfirm'))) return;

    revokeMutation.mutate(accessId, {
      onSuccess: () => {
        toast.success(t('revokeSuccess'));
      },
      onError: () => {
        toast.error(t('revokeFailed'));
      },
    });
  };

  return (
    <div className='space-y-6'>
      <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
        <CardHeader>
          <CardTitle className='text-xl font-bold flex items-center gap-2'>
            <Lock className='h-5 w-5' />
            {t('accessRequests')}
            {pendingRequests.length > 0 && (
              <span className='ml-auto text-sm font-normal bg-primary text-primary-foreground px-2 py-1 rounded-full'>
                {pendingRequests.length}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingRequests ? (
            <div className='flex items-center justify-center py-8'>
              <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
            </div>
          ) : pendingRequests.length === 0 ? (
            <div className='text-center py-8'>
              <p className='text-sm text-muted-foreground'>{t('noPendingRequests')}</p>
            </div>
          ) : (
            <div className='space-y-4'>
              {pendingRequests.map((request) => (
                <div
                  key={request.id}
                  className='flex items-center gap-3 p-4 bg-muted/50 rounded-lg'
                >
                  <Link href={`/profile/${request.requester?.slug}`}>
                    <Avatar className='h-10 w-10 cursor-pointer hover:ring-2 hover:ring-primary transition'>
                      <AvatarImage src={request.requester?.profilePictureUrl} />
                      <AvatarFallback>
                        {request.requester?.nickname?.charAt(0).toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                  </Link>
                  <div className='flex-1'>
                    <p className='font-medium'>
                      {t('accessRequestFrom')}{' '}
                      <Link
                        href={`/profile/${request.requester?.slug}`}
                        className='text-primary hover:underline'
                      >
                        {request.requester?.nickname || 'Unknown'}
                      </Link>
                    </p>
                    {request.message && (
                      <p className='text-sm text-muted-foreground mt-1'>{request.message}</p>
                    )}
                    <p className='text-xs text-muted-foreground mt-2'>
                      {new Date(request.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className='flex gap-2'>
                    <Button
                      size='sm'
                      variant='default'
                      onClick={() => handleApproveClick(request.id)}
                      disabled={respondMutation.isPending}
                    >
                      <Check className='h-4 w-4' />
                    </Button>
                    <Button
                      size='sm'
                      variant='destructive'
                      onClick={() => handleReject(request.id)}
                      disabled={respondMutation.isPending}
                    >
                      <X className='h-4 w-4' />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
        <CardHeader>
          <CardTitle className='text-xl font-bold'>{t('grantedAccess')}</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingAccesses ? (
            <div className='flex items-center justify-center py-8'>
              <Loader2 className='h-8 w-8 animate-spin text-muted-foreground' />
            </div>
          ) : !grantedAccesses || grantedAccesses.length === 0 ? (
            <div className='text-center py-8'>
              <p className='text-sm text-muted-foreground'>{t('noGrantedAccess')}</p>
            </div>
          ) : (
            <div className='space-y-3'>
              {grantedAccesses.map((access) => (
                <div
                  key={access.id}
                  className='flex items-center gap-3 p-4 bg-muted/50 rounded-lg'
                >
                  <Link href={`/profile/${access.user?.slug}`}>
                    <Avatar className='h-10 w-10 cursor-pointer hover:ring-2 hover:ring-primary transition'>
                      <AvatarImage src={access.user?.profilePictureUrl} />
                      <AvatarFallback>
                        {access.user?.nickname?.charAt(0).toUpperCase() || '?'}
                      </AvatarFallback>
                    </Avatar>
                  </Link>
                  <div className='flex-1'>
                    <p className='font-medium'>
                      <Link
                        href={`/profile/${access.user?.slug}`}
                        className='text-primary hover:underline'
                      >
                        {access.user?.nickname || 'Unknown'}
                      </Link>
                    </p>
                    <p className='text-xs text-muted-foreground mt-1'>
                      {t('grantedOn', { date: new Date(access.grantedAt).toLocaleDateString() })}
                    </p>
                    <div className='flex items-center gap-2 mt-1'>
                      <p className='text-xs text-muted-foreground'>
                        {t('durationLabel', { duration: t(`duration${access.duration as AccessDuration}`) })}
                      </p>
                      {access.expiresAt && (
                        <div className='flex items-center gap-1 text-xs'>
                          <Clock className='h-3 w-3 text-amber-500' />
                          <span className='text-amber-600 dark:text-amber-400 font-medium'>
                            {t('expiresIn', { time: getTimeRemaining(access.expiresAt) })}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                  <Button
                    size='sm'
                    variant='destructive'
                    onClick={() => handleRevoke(access.id)}
                    disabled={revokeMutation.isPending}
                  >
                    <Trash2 className='h-4 w-4' />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={durationDialogOpen} onOpenChange={setDurationDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('selectDuration')}</DialogTitle>
            <DialogDescription>
              {t('chooseDuration')}
            </DialogDescription>
          </DialogHeader>

          <div className='py-4'>
            <Select
              value={selectedDuration}
              onValueChange={(value) => setSelectedDuration(value as AccessDuration)}
            >
              <SelectTrigger>
                <SelectValue placeholder='Select duration' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={AccessDuration.HOURS_24}>{t('duration24h')}</SelectItem>
                <SelectItem value={AccessDuration.HOURS_48}>{t('duration48h')}</SelectItem>
                <SelectItem value={AccessDuration.WEEK_1}>{t('duration1w')}</SelectItem>
                <SelectItem value={AccessDuration.MONTH_1}>{t('duration1m')}</SelectItem>
                <SelectItem value={AccessDuration.PERMANENT}>{t('durationPermanent')}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button
              variant='outline'
              onClick={() => setDurationDialogOpen(false)}
              disabled={respondMutation.isPending}
            >
              {t('cancel')}
            </Button>
            <Button
              onClick={handleConfirmApprove}
              disabled={respondMutation.isPending}
            >
              {respondMutation.isPending ? (
                <>
                  <Loader2 className='h-4 w-4 mr-2 animate-spin' />
                  {t('granting')}
                </>
              ) : (
                t('grantAccess')
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
