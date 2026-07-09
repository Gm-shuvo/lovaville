'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { AlertTriangle, Mail, Shield } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';

/**
 * Account Blocked Page
 *
 * This page is shown to users whose accounts have been blocked, suspended, or deleted.
 * It provides information about why they can't access the platform and contact options.
 */
export default function AccountBlockedPage() {
  const t = useTranslations('accountBlocked');
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration issues by only accessing store after mount
  useEffect(() => {
    setMounted(true);
  }, []);

  const handleContactSupport = () => {
    window.open('mailto:contact@moderering.com?subject=Account Access Issue', '_blank');
  };

  const handleLogout = () => {
    if (!mounted) return;

    // Clear auth state and redirect to login
    const clearTokens = useAuthStore.getState().clearTokens;
    clearTokens();
    queryClient.clear();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 p-4">
      {/* Language Switcher - Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>

      {/* Decorative blur circles */}
      <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10">
        <Card className="border-red-200/50 dark:border-red-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-red-500/10 rounded-2xl overflow-hidden">
          <CardHeader className="text-center pb-4 sm:pb-6">
            <div className="mx-auto w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-red-500 to-rose-500 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-red-500/30">
              <Shield className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
            </div>
            <CardTitle className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">
              {t('title')}
            </CardTitle>
            <CardDescription className="text-base sm:text-lg text-gray-600 dark:text-gray-300 mt-2">
              {t('description')}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            {/* Restriction Notice */}
            <div className="bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30 border border-red-200 dark:border-red-800 rounded-xl p-4 sm:p-5 shadow-sm">
              <div className="flex items-start space-x-3">
                <div className="p-2 bg-gradient-to-br from-red-500 to-rose-500 rounded-lg shrink-0 shadow-md shadow-red-500/20">
                  <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <div className="text-sm flex-1">
                  <p className="font-bold text-red-900 dark:text-red-100 mb-1">
                    {t('status.title')}
                  </p>
                  <p className="text-red-800 dark:text-red-200 mb-2">
                    {t('status.message')}
                  </p>
                  <ul className="mt-2 list-disc list-inside text-red-700 dark:text-red-300 space-y-1">
                    <li>{t('status.reasons.guidelines')}</li>
                    <li>{t('status.reasons.suspicious')}</li>
                    <li>{t('status.reasons.verification')}</li>
                    <li>{t('status.reasons.admin')}</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Next Steps */}
            <div className="space-y-4">
              <h3 className="font-semibold">{t('nextSteps.title')}</h3>

              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <Mail className="w-5 h-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="font-medium">{t('nextSteps.contactSupport.title')}</p>
                    <p className="text-sm text-muted-foreground">
                      {t('nextSteps.contactSupport.description')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3 pt-4">
              <Button
                onClick={handleContactSupport}
                className="w-full h-12 text-base bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-105 font-semibold"
              >
                <Mail className="w-4 h-4 mr-2" />
                {t('actions.contactSupport')}
              </Button>

              <Button
                variant="outline"
                onClick={handleLogout}
                className="w-full h-12 text-base border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
              >
                {t('actions.backToLogin')}
              </Button>
            </div>

            {/* Contact Information */}
            <div className="text-center pt-4 border-t">
              <p className="text-xs text-muted-foreground">
                {t('support.email')}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
