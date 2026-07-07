'use client';

import { ReactNode, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { Mail, Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { LogCategory, logger } from '@/lib/logger';
import { api } from '@/lib/api';
import { useLogout } from '@/hooks/api/useAuthApi';

interface RequireEmailVerifiedProps {
  children: ReactNode;
}

export function RequireEmailVerified({ children }: RequireEmailVerifiedProps) {
  const t = useTranslations('requireEmailVerified');
  const { user, isInitialized } = useAuth();
  const logoutMutation = useLogout();
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState('');

  // Allow access if email is verified
  if (user?.emailVerified) {
    return <>{children}</>;
  }

  // Show loading if not initialized
  if (!isInitialized || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20">
        <div className="p-4 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl shadow-lg shadow-purple-500/30">
          <Loader2 className="h-8 w-8 animate-spin text-white" />
        </div>
      </div>
    );
  }

  const handleResendEmail = async () => {
    if (!user?.email) {
      setResendError(t('errorEmailNotFound'));
      return;
    }

    setIsResending(true);
    setResendError('');
    setResendSuccess(false);

    try {
      await api.post('/auth/resend-verification-email', {
        email: user.email,
      });

      setResendSuccess(true);
      logger.info(LogCategory.AUTH, 'Verification email resent successfully');
    } catch (error: unknown) {
      const errorObj = error as { response?: { data?: { message?: string } } };
      const message = errorObj?.response?.data?.message || 'Error sending email';
      setResendError(message);
      logger.error(LogCategory.AUTH, 'Failed to resend verification email', error);
    } finally {
      setIsResending(false);
    }
  };

  const handleBackToDashboard = () => {
    // Logout user and redirect to login page
    logoutMutation.mutate();
  };

  // Block access if email is not verified
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 p-4">
      {/* Language Switcher - Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>

      {/* Decorative blur circles */}
      <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <Card className="w-full max-w-md relative z-10 border-purple-200/50 dark:border-purple-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-purple-500/10 rounded-2xl overflow-hidden">
        <CardHeader className="text-center pb-4 sm:pb-6">
          <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-purple-500/30">
            <Mail className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
          </div>
          <CardTitle className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
            {t('title')}
          </CardTitle>
          <CardDescription className="text-base text-gray-600 dark:text-gray-300 mt-2">
            {t('description')}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 sm:space-y-6">
          <div className="bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30 border border-purple-200 dark:border-purple-800 p-4 sm:p-5 rounded-xl shadow-sm">
            <p className="text-sm font-medium text-purple-900 dark:text-purple-100">
              {t('emailSentTo')}
            </p>
            <p className="text-sm font-bold text-purple-900 dark:text-purple-100 mt-1">
              {user.email}
            </p>
            <p className="text-xs text-purple-700 dark:text-purple-300 mt-3">
              {t('instructions')}
            </p>
          </div>

          {resendSuccess && (
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border border-green-200 dark:border-green-800 p-3 sm:p-4 rounded-xl shadow-sm">
              <p className="text-sm text-green-800 dark:text-green-200 font-medium">
                {t('resendSuccess')}
              </p>
            </div>
          )}

          {resendError && (
            <div className="bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30 border border-red-200 dark:border-red-800 p-3 sm:p-4 rounded-xl shadow-sm">
              <p className="text-sm text-red-800 dark:text-red-200 font-medium">
                {resendError}
              </p>
            </div>
          )}

          <div className="space-y-2 sm:space-y-3 pt-2">
            <Button
              onClick={handleResendEmail}
              disabled={isResending || resendSuccess}
              className="w-full h-12 text-base bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-105 font-semibold"
            >
              {isResending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                  {t('actions.sending')}
                </>
              ) : (
                t('actions.resendEmail')
              )}
            </Button>

            <Button
              onClick={handleBackToDashboard}
              variant="outline"
              className="w-full h-12 text-base border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
              disabled={logoutMutation.isPending}
            >
              {logoutMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 sm:h-5 sm:w-5 animate-spin" />
                  {t('actions.sending')}
                </>
              ) : (
                t('actions.backToDashboard')
              )}
            </Button>
          </div>

          <div className="text-center pt-2">
            <p className="text-xs text-muted-foreground">
              {t('helpText')}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
