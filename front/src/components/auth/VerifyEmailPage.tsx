'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { Loader2, CheckCircle2, XCircle, Mail } from 'lucide-react';
import { api } from '@/lib/api';
import { LogCategory, logger } from '@/lib/logger';
import { useAuth } from '@/hooks/useAuth';

type VerifyStatus = 'verifying' | 'success' | 'error' | 'expired';

export default function VerifyEmailPage() {
  const t = useTranslations('verifyEmail');
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [status, setStatus] = useState<VerifyStatus>('verifying');
  const [errorMessage, setErrorMessage] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [resendError, setResendError] = useState('');
  const token = searchParams.get('token');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setErrorMessage(t('states.error.tokenMissing'));
      return;
    }

    const verifyEmail = async () => {
      try {
        const response = await api.post('/auth/verify-email', { token });

        if (response.data.success) {
          setStatus('success');
          logger.info(LogCategory.AUTH, 'Email verified successfully');

          await queryClient.invalidateQueries({ queryKey: ['auth', 'currentUser'] });

          setTimeout(() => {
            router.replace('/profile-setup');
          }, 2000);
        } else {
          setStatus('error');
          setErrorMessage(response.data.message || 'Verification error');
        }
      } catch (error: unknown) {
        logger.error(LogCategory.AUTH, 'Email verification failed', error);

        const errorObj = error as { response?: { data?: { message?: string } }; message?: string };
        const message = errorObj?.response?.data?.message || errorObj?.message;

        if (message?.includes('expired')) {
          setStatus('expired');
        } else {
          setStatus('error');
          setErrorMessage(message || 'An error occurred');
        }
      }
    };

    verifyEmail();
  }, [token, router, queryClient, t]);

  const handleResendEmail = async () => {
    if (!user?.email) {
      setResendError(t('states.expired.resendError'));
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

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20">
      {/* Language Switcher - Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>

      {/* Decorative blur circles */}
      <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:px-8 relative z-10">
        <div className="mx-auto w-full max-w-md">
          <Card className="border-purple-200/50 dark:border-purple-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-purple-500/10 rounded-2xl overflow-hidden">
            <CardHeader className="space-y-2 sm:space-y-3 pb-4 sm:pb-6">
              <CardTitle className="text-xl sm:text-2xl font-bold text-center bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                {t('title')}
              </CardTitle>
              <CardDescription className="text-center text-sm sm:text-base text-gray-600 dark:text-gray-300">
                {status === 'verifying' && t('states.verifying.description')}
                {status === 'success' && t('states.success.description')}
                {status === 'error' && t('states.error.description')}
                {status === 'expired' && t('states.expired.description')}
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Verifying State */}
              {status === 'verifying' && (
                <div className="flex flex-col items-center justify-center space-y-4 py-8 sm:py-12">
                  <div className="p-4 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl shadow-lg shadow-purple-500/30">
                    <Loader2 className="h-12 w-12 sm:h-16 sm:w-16 animate-spin text-white" />
                  </div>
                  <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
                    {t('states.verifying.message')}
                  </p>
                </div>
              )}

              {/* Success State */}
              {status === 'success' && (
                <div className="flex flex-col items-center justify-center space-y-4 py-8 sm:py-12">
                  <div className="p-4 bg-gradient-to-br from-green-500 to-emerald-500 rounded-2xl shadow-lg shadow-green-500/30">
                    <CheckCircle2 className="h-12 w-12 sm:h-16 sm:w-16 text-white" />
                  </div>
                  <div className="text-center space-y-2">
                    <p className="font-bold text-base sm:text-lg text-gray-900 dark:text-gray-100">
                      {t('states.success.title')}
                    </p>
                    <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
                      {t('states.success.message')}
                    </p>
                  </div>
                </div>
              )}

              {/* Error State */}
              {status === 'error' && (
                <div className="flex flex-col items-center justify-center space-y-4 py-8 sm:py-12">
                  <div className="p-4 bg-gradient-to-br from-red-500 to-rose-500 rounded-2xl shadow-lg shadow-red-500/30">
                    <XCircle className="h-12 w-12 sm:h-16 sm:w-16 text-white" />
                  </div>
                  <div className="text-center space-y-2">
                    <p className="font-bold text-base sm:text-lg text-gray-900 dark:text-gray-100">
                      {t('states.error.title')}
                    </p>
                    <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
                      {errorMessage}
                    </p>
                  </div>
                  <Button
                    onClick={() => router.replace('/login')}
                    variant="outline"
                    className="w-full border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
                  >
                    {t('actions.backToLogin')}
                  </Button>
                </div>
              )}

              {/* Expired State */}
              {status === 'expired' && (
                <div className="flex flex-col items-center justify-center space-y-4 py-8 sm:py-12">
                  <div className="p-4 bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl shadow-lg shadow-amber-500/30">
                    <Mail className="h-12 w-12 sm:h-16 sm:w-16 text-white" />
                  </div>
                  <div className="text-center space-y-2">
                    <p className="font-bold text-base sm:text-lg text-gray-900 dark:text-gray-100">
                      {t('states.expired.title')}
                    </p>
                    <p className="text-sm sm:text-base text-gray-600 dark:text-gray-300">
                      {t('states.expired.message')}
                    </p>
                  </div>

                  {resendSuccess && (
                    <div className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border border-green-200 dark:border-green-800 p-3 sm:p-4 rounded-xl w-full shadow-sm">
                      <p className="text-sm sm:text-base text-green-800 dark:text-green-200 text-center font-medium">
                        {t('states.expired.resendSuccess')}
                      </p>
                    </div>
                  )}

                  {resendError && (
                    <div className="bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30 border border-red-200 dark:border-red-800 p-3 sm:p-4 rounded-xl w-full shadow-sm">
                      <p className="text-sm sm:text-base text-red-800 dark:text-red-200 text-center font-medium">
                        {resendError}
                      </p>
                    </div>
                  )}

                  <div className="w-full space-y-2 sm:space-y-3">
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
                      onClick={() => router.replace('/login')}
                      variant="outline"
                      className="w-full h-12 text-base border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
                    >
                      {t('actions.backToLogin')}
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
