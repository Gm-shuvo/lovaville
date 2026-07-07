'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAdminDeleteUser } from '@/hooks/api/useUserApi';
import { Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const adminDeleteSchema = z.object({
  reason: z.string().min(10, 'Reason must be at least 10 characters'),
  adminNotes: z.string().optional(),
});

type AdminDeleteForm = z.infer<typeof adminDeleteSchema>;

interface AdminDeleteUserDialogProps {
  userId: string;
  userEmail: string;
  onSuccess?: () => void;
}

export const AdminDeleteUserDialog = ({ userId, userEmail, onSuccess }: AdminDeleteUserDialogProps) => {
  const [open, setOpen] = useState(false);
  const deleteUser = useAdminDeleteUser();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<AdminDeleteForm>({
    resolver: zodResolver(adminDeleteSchema),
  });

  const onSubmit = async (data: AdminDeleteForm) => {
    try {
      await deleteUser.mutateAsync({
        userId,
        reason: data.reason,
        adminNotes: data.adminNotes,
      });

      toast.success(`User ${userEmail} has been permanently deleted`);
      setOpen(false);
      onSuccess?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to delete user');
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      reset();
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <Trash2 className="h-4 w-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>Delete User Account?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete <strong>{userEmail}</strong> and all associated data. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <Label htmlFor="reason">Reason (required)</Label>
            <Input
              id="reason"
              {...register('reason')}
              disabled={isSubmitting}
              placeholder="Why are you deleting this user?"
            />
            {errors.reason && (
              <p className="text-sm text-red-500 mt-1">{errors.reason.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="adminNotes">Admin Notes (optional)</Label>
            <Textarea
              id="adminNotes"
              {...register('adminNotes')}
              disabled={isSubmitting}
              placeholder="Additional details for audit trail"
            />
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
            <Button
              type="submit"
              variant="destructive"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete User Permanently'
              )}
            </Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
};
