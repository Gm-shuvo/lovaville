'use client';

import { AlertTriangle, ArrowLeft, Home } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LanguageSwitcher } from '@/components/ui/language-switcher';
import { ShowIfAuthenticated, ShowIfNotAuthenticated } from '@/guards/ConditionalRender';
import { useAuthApi } from '@/hooks/api/useAuthApi';
import { useAuth } from '@/hooks/useAuth';

function UnauthorizedContent() {
  const t = useTranslations('unauthorized');
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, userRoles } = useAuth();
  const { logoutUser } = useAuthApi();

  const from = searchParams.get('from') || 'this page';
  const requiredRoles = searchParams.get('roles')?.split(',') || [];

  useEffect(() => {
    // Auto-redirect after 10 seconds if user wants to go back
    const timer = setTimeout(() => {
      router.back();
    }, 10000);

    return () => clearTimeout(timer);
  }, [router]);

  const handleGoBack = () => {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const handleGoHome = () => {
    router.push('/');
  };

  const handleLogout = () => {
    logoutUser();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 py-12 px-4 sm:px-6 lg:px-8">
      {/* Language Switcher - Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>

      {/* Decorative blur circles */}
      <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md space-y-6 relative z-10">
        <Card className="border-amber-200/50 dark:border-amber-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-amber-500/10 rounded-2xl overflow-hidden">
          <CardHeader className="text-center pb-4 sm:pb-6">
            <div className="mx-auto mb-4 w-14 h-14 sm:w-16 sm:h-16 bg-gradient-to-br from-amber-500 to-orange-500 rounded-full flex items-center justify-center shadow-lg shadow-amber-500/30">
              <AlertTriangle className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
            </div>
            <CardTitle className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
              {t('title')}
            </CardTitle>
            <CardDescription className="text-base text-gray-600 dark:text-gray-300 mt-2">
              {t('description')}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6">
            <div className="text-center space-y-2">
              <p className="text-muted-foreground">
                {t('attemptedAccess', { from })}
              </p>

              <ShowIfAuthenticated>
                <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                  <div className="text-sm">
                    <span className="font-medium text-foreground">{t('authenticated.yourAccount')}</span>
                    <p className="text-muted-foreground">{user?.nickname || user?.email?.split('@')[0] || 'User'}</p>
                  </div>

                  <div className="text-sm">
                    <span className="font-medium text-foreground">{t('authenticated.yourRoles')}</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {userRoles.length > 0 ? (
                        userRoles.map((role) => (
                          <span
                            key={role}
                            className="px-2 py-1 text-xs bg-primary/10 text-primary rounded-full"
                          >
                            {role}
                          </span>
                        ))
                      ) : (
                        <span className="text-muted-foreground text-xs">{t('authenticated.noRoles')}</span>
                      )}
                    </div>
                  </div>

                  {requiredRoles.length > 0 && (
                    <div className="text-sm">
                      <span className="font-medium text-foreground">{t('authenticated.requiredRoles')}</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {requiredRoles.map((role) => (
                          <span
                            key={role}
                            className="px-2 py-1 text-xs bg-destructive/10 text-destructive rounded-full"
                          >
                            {role}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </ShowIfAuthenticated>

              <ShowIfNotAuthenticated>
                <div className="bg-warning/10 border border-warning/20 p-4 rounded-lg">
                  <p className="text-sm text-warning">
                    {t('notAuthenticated.message')}
                  </p>
                </div>
              </ShowIfNotAuthenticated>
            </div>

            <div className="space-y-3">
              <ShowIfAuthenticated>
                <Button
                  onClick={handleGoBack}
                  variant="outline"
                  className="w-full h-12 text-base border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  {t('actions.goBack')}
                </Button>

                <Button
                  onClick={handleGoHome}
                  className="w-full h-12 text-base bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-105 font-semibold"
                >
                  <Home className="mr-2 h-4 w-4" />
                  {t('actions.goToDashboard')}
                </Button>

                <div className="text-center">
                  <button
                    onClick={handleLogout}
                    className="text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 focus:outline-none focus:underline transition-colors font-medium"
                  >
                    {t('actions.switchAccount')}
                  </button>
                </div>
              </ShowIfAuthenticated>

              <ShowIfNotAuthenticated>
                <Button
                  onClick={() => router.push('/login')}
                  className="w-full h-12 text-base bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-105 font-semibold"
                >
                  {t('actions.signIn')}
                </Button>

                <Button
                  onClick={() => router.push('/')}
                  variant="outline"
                  className="w-full h-12 text-base border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
                >
                  <Home className="mr-2 h-4 w-4" />
                  {t('actions.goHome')}
                </Button>
              </ShowIfNotAuthenticated>
            </div>

            <div className="text-center text-xs text-muted-foreground">
              <p>{t('redirect')}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-purple-200/50 dark:border-purple-800/50 bg-gradient-to-br from-purple-50/50 to-indigo-50/50 dark:from-purple-950/30 dark:to-indigo-950/30 backdrop-blur-sm shadow-lg shadow-purple-500/5 rounded-2xl overflow-hidden">
          <CardHeader>
            <CardTitle className="text-lg font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              {t('help.title')}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-gray-600 dark:text-gray-300 space-y-2">
            <p className="font-medium">
              {t('help.message')}
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>{t('help.steps.contactAdmin')}</li>
              <li>{t('help.steps.checkPermissions')}</li>
              <li>{t('help.steps.tryAgain')}</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function UnauthorizedFallback() {
  const t = useTranslations('unauthorized');

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20">
      <div className="w-full max-w-md">
        <Card className="border-purple-200/50 dark:border-purple-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-purple-500/10 rounded-2xl overflow-hidden">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-14 h-14 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-full flex items-center justify-center shadow-lg shadow-purple-500/30">
              <AlertTriangle className="h-7 w-7 text-white animate-pulse" />
            </div>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              {t('loading')}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>
    </div>
  );
}

export default function UnauthorizedPage() {
  return (
    <Suspense fallback={<UnauthorizedFallback />}>
      <UnauthorizedContent />
    </Suspense>
  );
}
