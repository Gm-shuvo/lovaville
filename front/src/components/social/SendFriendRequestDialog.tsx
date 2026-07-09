'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, UserPlus } from 'lucide-react';
import { useForm } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';

import { type SendFriendRequestFormData, sendFriendRequestSchema } from '@/lib/validations/social';
import { useTranslations } from 'next-intl';

interface SendFriendRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userName: string;
  onSend: (message: string) => void;
  isLoading?: boolean;
}

export function SendFriendRequestDialog({
  open,
  onOpenChange,
  userName,
  onSend,
  isLoading = false,
}: SendFriendRequestDialogProps) {
  const t = useTranslations('friends.sendRequest');
  const form = useForm<SendFriendRequestFormData>({
    resolver: zodResolver(sendFriendRequestSchema),
    defaultValues: {
      message: '',
    },
  });

  const onSubmit = (data: SendFriendRequestFormData) => {
    onSend(data.message);
    form.reset();
  };

  const handleSubmitClick = () => {
    form.handleSubmit(onSubmit)();
  };

  const handleCancel = () => {
    form.reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <UserPlus className="h-5 w-5 text-primary" />
            <span>{t('title')}</span>
          </DialogTitle>
          <DialogDescription>
            {t('description', { name: userName })}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void form.handleSubmit(onSubmit)(e);
            }}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-sm font-medium">
                    {t('messageLabel')}
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder={t('messagePlaceholder', { name: userName })}
                      disabled={isLoading}
                      className="min-h-[80px] resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="flex space-x-2 sm:space-x-0">
              <Button
                type="button"
                variant="outline"
                onClick={handleCancel}
                disabled={isLoading}
                className="flex-1 sm:flex-none"
              >
                {t('cancel')}
              </Button>
              <Button
                type="button"
                onClick={handleSubmitClick}
                disabled={isLoading}
                className="flex-1 sm:flex-none"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('sending')}
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-2 h-4 w-4" />
                    {t('send')}
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
