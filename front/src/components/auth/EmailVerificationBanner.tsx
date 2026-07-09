'use client';

import { useState } from 'react';
import { X, Mail, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { api } from '@/lib/api';
import { LogCategory, logger } from '@/lib/logger';
import { useAuth } from '@/hooks/useAuth';

export function EmailVerificationBanner() {
  const t = useTranslations('emailVerificationBanner');
  const { user } = useAuth();
  const [isVisible, setIsVisible] = useState(true);
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState('');

  // Don't show banner if email is verified or user not logged in
  if (!user || user.emailVerified || !isVisible) {
    return null;
  }

  const handleResendEmail = async () => {
    if (!user.email) return;

    setIsResending(true);
    setResendError('');
    setResendSuccess(false);

    try {
      await api.post('/auth/resend-verification-email', {
        email: user.email,
      });

      setResendSuccess(true);
      logger.info(LogCategory.AUTH, 'Verification email resent successfully');

      setTimeout(() => {
        setResendSuccess(false);
      }, 5000);
    } catch (error: unknown) {
      const errorObj = error as { response?: { data?: { message?: string } } };
      const message = errorObj?.response?.data?.message || 'Error sending email';
      setResendError(message);
      logger.error(LogCategory.AUTH, 'Failed to resend verification email', error);
    } finally {
      setIsResending(false);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
  };

  return (
    <Alert className="relative border-purple-200/50 dark:border-purple-800/50 bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 dark:from-purple-950/30 dark:via-indigo-950/30 dark:to-purple-950/30 rounded-none border-x-0 border-t-0 shadow-sm">
      <div className="p-2 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-lg shrink-0 shadow-md shadow-purple-500/20">
        <Mail className="h-4 w-4 text-white" />
      </div>
      <AlertDescription className="flex items-center justify-between gap-4 pr-8">
        <div className="flex-1">
          <p className="text-sm font-bold text-purple-900 dark:text-purple-100">
            {t('title')}
          </p>
          <p className="text-xs text-purple-800 dark:text-purple-200 mt-1">
            {t('message', { email: user.email || '' })}
          </p>
          {resendSuccess && (
            <div className="mt-2 inline-flex items-center gap-1 bg-gradient-to-r from-green-100 to-emerald-100 dark:from-green-900/50 dark:to-emerald-900/50 px-2 py-1 rounded-md">
              <p className="text-xs text-green-700 dark:text-green-300 font-medium">
                {t('resendSuccess')}
              </p>
            </div>
          )}
          {resendError && (
            <div className="mt-2 inline-flex items-center gap-1 bg-gradient-to-r from-red-100 to-rose-100 dark:from-red-900/50 dark:to-rose-900/50 px-2 py-1 rounded-md">
              <p className="text-xs text-red-700 dark:text-red-300 font-medium">
                {resendError}
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleResendEmail}
            disabled={isResending || resendSuccess}
            className="border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
          >
            {isResending ? (
              <>
                <Loader2 className="mr-2 h-3 w-3 animate-spin" />
                {t('sending')}
              </>
            ) : (
              t('resend')
            )}
          </Button>

          <Button
            size="icon"
            variant="ghost"
            onClick={handleDismiss}
            className="absolute right-2 top-2 h-6 w-6 text-purple-600 dark:text-purple-400 hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-all rounded-lg"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}
