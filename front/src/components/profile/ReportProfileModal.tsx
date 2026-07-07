'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useCreateProfileReport } from '@/hooks/api/useProfileReportApi';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

interface ReportProfileModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportedUserId: string;
  reportedUserName: string;
}

export const ReportProfileModal = ({
  open,
  onOpenChange,
  reportedUserId,
  reportedUserName,
}: ReportProfileModalProps) => {
  const t = useTranslations('profile.reportModal');
  const [reason, setReason] = useState('');
  const createReportMutation = useCreateProfileReport();

  const handleSubmit = async () => {
    if (reason.trim().length < 10) {
      toast.error(t('minCharacters'));
      return;
    }

    try {
      await createReportMutation.mutateAsync({
        reportedUserId,
        reason: reason.trim(),
      });

      toast.success(t('success'));
      setReason('');
      onOpenChange(false);
    } catch (error) {
      console.error('Error submitting report:', error);
      const errorMessage =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || t('failed');
      toast.error(errorMessage);
    }
  };

  const handleClose = () => {
    setReason('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <div className='flex items-center space-x-2'>
            <div className='p-2 bg-error/10 rounded-full'>
              <AlertTriangle className='h-5 w-5 text-error' />
            </div>
            <DialogTitle>{t('title')}</DialogTitle>
          </div>
          <DialogDescription>
            {t('description', { name: reportedUserName })}
          </DialogDescription>
        </DialogHeader>

        <div className='space-y-4 py-4'>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>
              {t('reasonLabel')} <span className='text-error'>*</span>
            </label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={t('reasonPlaceholder')}
              rows={5}
              className='resize-none'
              maxLength={1000}
            />
            <p className='text-xs text-muted-foreground text-right'>
              {t('characters', { count: reason.length })}
            </p>
          </div>

          <div className='p-3 bg-muted/50 rounded-lg'>
            <p className='text-xs text-muted-foreground'>
              {t('warningText')}
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant='outline' onClick={handleClose} disabled={createReportMutation.isPending}>
            {t('cancel')}
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={reason.trim().length < 10 || createReportMutation.isPending}
            variant='destructive'
          >
            {createReportMutation.isPending ? (
              <>
                <Loader2 className='h-4 w-4 mr-2 animate-spin' />
                {t('submitting')}
              </>
            ) : (
              t('submit')
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
