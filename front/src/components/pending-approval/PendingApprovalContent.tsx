'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { useAuthApi } from '@/hooks/api/useAuthApi';
import { useUserStatus } from '@/hooks/useUserStatus';
import { CalendarDays, CheckCircle, Clock, ExternalLink, Mail, User, Video } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

/**
 * PendingApprovalContent Component
 *
 * Client component that handles the interactive parts of the pending approval page:
 * - User email retrieval from session storage
 * - Schedule call action
 * - Logout functionality
 */
export const PendingApprovalContent = () => {
  const t = useTranslations('pendingApproval');
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string>('');
  const { logoutUser } = useAuthApi();

  // Use the status hook to automatically redirect when user becomes ACTIVE
  // The hook handles the redirection automatically when status changes
  const { isLoading } = useUserStatus();

  // Get user email from session storage (set during registration)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const email = sessionStorage.getItem('pendingUserEmail');
      if (email) {
        setUserEmail(email);
      }
    }
  }, []);

  // Automatic redirection is handled by useUserStatus hook
  // When user status changes to ACTIVE, they'll be redirected to home page

  const handleScheduleCall = () => {
    const schedulerUrl = 'https://calendly.com/alexandresossou-moderering/30min';
    window.open(schedulerUrl, '_blank');
  };

  const handleBackToLogin = () => {
    // Clear any pending user data
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('pendingUserId');
      sessionStorage.removeItem('pendingUserEmail');
    }
    logoutUser();
  };

  // Show loading state while checking status
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="text-gray-600 dark:text-gray-400">{t('checkingStatus')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 p-4 sm:p-6">
      {/* Decorative blur circles */}
      <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      {/* Language Switcher - Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-2xl space-y-4 sm:space-y-6 relative z-10">
        {/* Main Status Card */}
        <Card className="border-amber-200/50 dark:border-amber-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-amber-500/10 rounded-2xl overflow-hidden">
          <CardHeader className="text-center pb-3 sm:pb-4 px-4 sm:px-6 pt-4 sm:pt-6">
            <div className="mx-auto w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full flex items-center justify-center mb-3 sm:mb-4 shadow-lg shadow-amber-500/30">
              <Clock className="w-6 h-6 sm:w-8 sm:h-8 text-white" />
            </div>
            <CardTitle className="text-xl sm:text-2xl bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent font-bold">
              {t('mainCard.title')}
            </CardTitle>
            <CardDescription className="text-base sm:text-lg text-gray-600 dark:text-gray-300">
              {t('mainCard.description')}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 sm:space-y-6 px-4 sm:px-6 pb-4 sm:pb-6">
            {/* User Info */}
            {userEmail && (
              <div className="flex items-center space-x-3 p-3 sm:p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-200/50 dark:border-purple-800/50 rounded-lg">
                <div className="p-1.5 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-md shadow-sm shadow-purple-500/20 flex-shrink-0">
                  <User className="w-3 h-3 sm:w-4 sm:h-4 text-white" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm sm:text-base text-purple-900 dark:text-purple-100">{t('userInfo.registeredEmail')}</p>
                  <p className="text-xs sm:text-sm text-purple-600 dark:text-purple-400 break-all">{userEmail}</p>
                </div>
              </div>
            )}

            {/* Status Steps */}
            <div className="space-y-3 sm:space-y-4">
              <h3 className="font-semibold text-base sm:text-lg bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">{t('progress.title')}</h3>

              <div className="space-y-2 sm:space-y-3">
                {/* Step 1 - Complete */}
                <div className="flex items-start space-x-3 p-3 bg-green-50 dark:bg-green-900/10 border border-green-200/50 dark:border-green-800/50 rounded-lg">
                  <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-green-700 dark:text-green-300 text-sm sm:text-base">{t('progress.steps.accountCreated.title')}</p>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">{t('progress.steps.accountCreated.description')}</p>
                  </div>
                </div>

                {/* Step 2 - Complete */}
                <div className="flex items-start space-x-3 p-3 bg-green-50 dark:bg-green-900/10 border border-green-200/50 dark:border-green-800/50 rounded-lg">
                  <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-green-700 dark:text-green-300 text-sm sm:text-base">{t('progress.steps.profileComplete.title')}</p>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">{t('progress.steps.profileComplete.description')}</p>
                  </div>
                </div>

                {/* Step 3 - Current */}
                <div className="flex items-start space-x-3 p-3 bg-amber-50 dark:bg-amber-900/10 border border-amber-200/50 dark:border-amber-800/50 rounded-lg">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-amber-700 dark:text-amber-300 text-sm sm:text-base">{t('progress.steps.identityVerification.title')}</p>
                    <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400">{t('progress.steps.identityVerification.description')}</p>
                  </div>
                </div>

                {/* Step 4 - Pending */}
                <div className="flex items-start space-x-3 p-3 bg-gray-50 dark:bg-gray-800/30 border border-gray-200/50 dark:border-gray-700/50 rounded-lg">
                  <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400 dark:text-gray-500 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-600 dark:text-gray-400 text-sm sm:text-base">{t('progress.steps.adminApproval.title')}</p>
                    <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-500">{t('progress.steps.adminApproval.description')}</p>
                  </div>
                </div>
              </div>
            </div>


            {/* Action Buttons */}
            <div className="space-y-2 sm:space-y-3">
              {/* Primary CTA - Validation immédiate */}
              <Button
                onClick={() => router.push('/validation')}
                className="w-full h-12 sm:h-14 text-sm sm:text-base font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:scale-105 transition-all"
                size="lg"
              >
                <Video className="w-5 h-5 sm:w-6 sm:h-6 mr-2" />
                <span className="flex-1 text-center">{t('actions.requestValidation')}</span>
              </Button>

              {/* Secondary - Schedule for later */}
              <Button
                onClick={handleScheduleCall}
                variant="outline"
                className="w-full h-10 sm:h-12 text-sm sm:text-base border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all"
                size="lg"
              >
                <CalendarDays className="w-4 h-4 sm:w-5 sm:h-5 mr-2" />
                <span className="flex-1 text-center">{t('actions.scheduleCall')}</span>
                <ExternalLink className="w-3 h-3 sm:w-4 sm:h-4 ml-2" />
              </Button>

              <Button
                variant="ghost"
                onClick={handleBackToLogin}
                className="w-full h-10 sm:h-12 text-sm sm:text-base text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30"
              >
                {t('actions.backToLogin')}
              </Button>
            </div>

            {/* Contact Information */}
            <div className="text-center pt-3 sm:pt-4 border-t border-purple-200/50 dark:border-purple-800/50">
              <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mb-2">
                {t('contact.needHelp')}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center space-y-1 sm:space-y-0 sm:space-x-2 text-xs sm:text-sm">
                <div className="flex items-center space-x-1 sm:space-x-2 text-gray-600 dark:text-gray-400">
                  <Mail className="w-3 h-3 sm:w-4 sm:h-4 flex-shrink-0" />
                  <span>{t('contact.contactUs')}</span>
                </div>
                <a
                  href="mailto:contact@moderering.com"
                  className="text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:underline break-all"
                >
                  contact@moderering.com
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Additional Information Card */}
        <Card className="border-purple-200/50 dark:border-purple-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-purple-500/10 rounded-2xl overflow-hidden">
          <CardHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
            <CardTitle className="text-base sm:text-lg bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent font-bold">{t('whyVerify.title')}</CardTitle>
          </CardHeader>
          <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
              {t('whyVerify.description')}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
