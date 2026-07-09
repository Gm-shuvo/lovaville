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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useProcessProfileReport } from '@/hooks/api/useProfileReportApi';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface ProfileReportResponseDto {
  id: string;
  reporterId: string;
  reportedUserId: string;
  reason: string;
  status: string;
  adminId?: string;
  adminNotes?: string;
  rejectionReason?: string;
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  reporter?: {
    id: string;
    fullName: string;
    nickname: string;
    email: string;
  };
  reportedUser?: {
    id: string;
    fullName: string;
    nickname: string;
    email: string;
  };
  admin?: {
    id: string;
    fullName: string;
    nickname: string;
  };
}

interface ProcessReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  report: ProfileReportResponseDto | null;
}

export const ProcessReportModal = ({
  open,
  onOpenChange,
  report,
}: ProcessReportModalProps) => {
  const [action, setAction] = useState<'APPROVED' | 'REJECTED' | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [adminNotes, setAdminNotes] = useState('');

  const processReportMutation = useProcessProfileReport();

  const handleSubmit = async () => {
    if (!action || !report) return;

    if (action === 'REJECTED' && rejectionReason.trim().length === 0) {
      toast.error('Please provide a reason for rejection');
      return;
    }

    try {
      await processReportMutation.mutateAsync({
        reportId: report.id,
        data: {
          action,
          rejectionReason: rejectionReason.trim() || undefined,
          adminNotes: adminNotes.trim() || undefined,
        },
      });

      toast.success(
        action === 'APPROVED'
          ? 'Report approved - User account has been deleted'
          : 'Report rejected successfully'
      );
      handleClose();
    } catch (error) {
      console.error('Error processing report:', error);
      const errorMessage =
        (error as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Failed to process report';
      toast.error(errorMessage);
    }
  };

  const handleClose = () => {
    setAction(null);
    setRejectionReason('');
    setAdminNotes('');
    onOpenChange(false);
  };

  if (!report) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>Process Profile Report</DialogTitle>
          <DialogDescription>
            Review and take action on this profile report
          </DialogDescription>
        </DialogHeader>

        <div className='space-y-6 py-4'>
          <div className='space-y-3'>
            <div className='p-4 bg-muted/50 rounded-lg space-y-2'>
              <div className='flex justify-between'>
                <span className='text-sm font-medium'>Reported User:</span>
                <span className='text-sm'>
                  {report.reportedUser?.fullName} (@{report.reportedUser?.nickname})
                </span>
              </div>
              <div className='flex justify-between'>
                <span className='text-sm font-medium'>Reporter:</span>
                <span className='text-sm'>{report.reporter?.fullName}</span>
              </div>
            </div>

            <div>
              <Label>Report Reason</Label>
              <div className='mt-2 p-3 bg-muted/30 rounded-lg'>
                <p className='text-sm'>{report.reason}</p>
              </div>
            </div>
          </div>

          <div className='space-y-3'>
            <Label>Action *</Label>
            <div className='grid grid-cols-2 gap-4'>
              <button
                onClick={() => setAction('APPROVED')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  action === 'APPROVED'
                    ? 'border-error bg-error/10'
                    : 'border-border hover:border-error/50'
                }`}
              >
                <CheckCircle2
                  className={`h-8 w-8 mx-auto mb-2 ${
                    action === 'APPROVED' ? 'text-error' : 'text-muted-foreground'
                  }`}
                />
                <p className='font-semibold text-sm'>Approve</p>
                <p className='text-xs text-muted-foreground mt-1'>
                  Delete reported user account
                </p>
              </button>

              <button
                onClick={() => setAction('REJECTED')}
                className={`p-4 rounded-lg border-2 transition-all ${
                  action === 'REJECTED'
                    ? 'border-green-500 bg-green-500/10'
                    : 'border-border hover:border-green-500/50'
                }`}
              >
                <XCircle
                  className={`h-8 w-8 mx-auto mb-2 ${
                    action === 'REJECTED' ? 'text-green-500' : 'text-muted-foreground'
                  }`}
                />
                <p className='font-semibold text-sm'>Reject</p>
                <p className='text-xs text-muted-foreground mt-1'>
                  Dismiss this report
                </p>
              </button>
            </div>
          </div>

          {action === 'REJECTED' && (
            <div className='space-y-2'>
              <Label>
                Rejection Reason <span className='text-error'>*</span>
              </Label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder='Explain why this report is being rejected (will be sent to the reporter)...'
                rows={3}
                maxLength={500}
              />
              <p className='text-xs text-muted-foreground text-right'>
                {rejectionReason.length}/500 characters
              </p>
            </div>
          )}

          <div className='space-y-2'>
            <Label>Admin Notes (Optional)</Label>
            <Textarea
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
              placeholder='Internal notes for record keeping...'
              rows={3}
              maxLength={1000}
            />
            <p className='text-xs text-muted-foreground text-right'>
              {adminNotes.length}/1000 characters
            </p>
          </div>

          {action === 'APPROVED' && (
            <div className='p-4 bg-error/10 border border-error rounded-lg'>
              <p className='text-sm font-semibold text-error'>Warning</p>
              <p className='text-xs text-muted-foreground mt-1'>
                Approving this report will permanently delete the reported user&apos;s account.
                This action cannot be undone.
              </p>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant='outline'
            onClick={handleClose}
            disabled={processReportMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!action || processReportMutation.isPending}
            variant={action === 'APPROVED' ? 'destructive' : 'default'}
          >
            {processReportMutation.isPending ? (
              <>
                <Loader2 className='h-4 w-4 mr-2 animate-spin' />
                Processing...
              </>
            ) : action === 'APPROVED' ? (
              'Approve & Delete User'
            ) : (
              'Reject Report'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
