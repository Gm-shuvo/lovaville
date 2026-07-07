'use client';

import { LanguageSwitcher } from '@/components/ui/language-switcher';
import Loading from '@/components/ui/Loading';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ShowIfNotAuthenticated } from '@/guards/ConditionalRender';
import { LogCategory, createComponentLogger, logger } from '@/lib/logger';
import { useAuthStore } from '@/store/authStore';
import { KeyRound, Shield, UserCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';

// Component logger for the login page
const componentLogger = createComponentLogger('AuthPage');

const CURRENT_YEAR = 2026;

function AuthPageContent() {
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const [activeTab, setActiveTab] = useState('login');
  const [isLogoZoomed, setIsLogoZoomed] = useState(false);
  const searchParams = useSearchParams();
  const { isInitialized, isAuthenticated } = useAuthStore();

  // Log component mount
  useEffect(() => {
    componentLogger.mount({
      searchParams: Object.fromEntries(searchParams.entries()),
      activeTab
    });

    return () => {
      componentLogger.unmount();
    };
  }, [searchParams, activeTab]);

  // Redirect handled by useLogin.onSuccess via determinePostLoginRedirect

  // Show loading while auth is initializing
  if (!isInitialized) {
    return <Loading description={tCommon('initializing')} fullscreen />;
  }

  // Show loading while redirecting authenticated users
  if (isAuthenticated) {
    return <Loading description={tCommon('redirecting')} fullscreen />;
  }

  return (
    <ShowIfNotAuthenticated
      fallback={<Loading description={tCommon('loading')} fullscreen />}
    >
      {/* Language Switcher - Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>

      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 flex flex-col lg:h-screen">
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 lg:h-full lg:overflow-hidden">

          {/* LEFT COLUMN - Branding */}
          <div className="flex flex-col justify-center py-10 px-6 sm:px-8 lg:px-16 bg-gradient-to-br from-purple-700 via-violet-600 to-sky-500 text-white relative overflow-hidden min-h-[50vh] lg:min-h-0">
            <div className="relative z-10 space-y-5 sm:space-y-7 lg:space-y-9 max-w-2xl mx-auto w-full">
              {/* Logo & Tagline */}
              <div className="space-y-4 sm:space-y-5">
                <div className="flex justify-center">
                  <Image
                    src="/icons/lovaville-logo.png"
                    alt={t('branding.title')}
                    width={1319}
                    height={354}
                    priority
                    className="h-auto w-64 max-w-full sm:w-80 lg:w-[26rem] drop-shadow-2xl"
                  />
                </div>
                <p className="text-base sm:text-lg md:text-xl lg:text-2xl font-light text-white/90 text-center">
                  {t('branding.subtitle')}
                </p>
              </div>

              {/* Features Grid */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:gap-4 pt-2">
                {/* 1. Respect & Consentement */}
                <div className="flex min-h-[8.5rem] flex-col items-center justify-center gap-1 p-2 text-center sm:min-h-[9.5rem] sm:gap-2 sm:p-3 lg:min-h-[11rem] lg:gap-2.5 lg:p-4 bg-white/10 rounded-lg sm:rounded-xl backdrop-blur-sm hover:bg-white/20 transition-all">
                  <UserCheck className="w-5 h-5 sm:w-6 sm:h-6 lg:w-8 lg:h-8 shrink-0" />
                  <p className="text-xs sm:text-sm lg:text-base font-semibold text-white leading-tight">{t('features.respect.title')}</p>
                </div>
                {/* 2. Technologie anti abus by moderering */}
                <div className="flex min-h-[8.5rem] flex-col items-center justify-center gap-1 p-2 text-center sm:min-h-[9.5rem] sm:gap-2 sm:p-3 lg:min-h-[11rem] lg:gap-2.5 lg:p-4 bg-white/10 rounded-lg sm:rounded-xl backdrop-blur-sm hover:bg-white/20 transition-all">
                  <Shield className="w-5 h-5 sm:w-6 sm:h-6 lg:w-8 lg:h-8 shrink-0" />
                  <p className="text-xs sm:text-sm lg:text-base font-semibold text-white leading-tight">{t('features.security.title')}</p>
                  <a
                    href="https://www.moderering.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-xs text-white/80 transition-colors hover:text-white hover:underline underline-offset-2"
                  >
                    {t('features.security.description')}
                  </a>
                </div>
                {/* 3. Secrets & protection */}
                <div className="flex min-h-[8.5rem] flex-col items-center justify-center gap-1 p-2 text-center sm:min-h-[9.5rem] sm:gap-2 sm:p-3 lg:min-h-[11rem] lg:gap-2.5 lg:p-4 bg-white/10 rounded-lg sm:rounded-xl backdrop-blur-sm hover:bg-white/20 transition-all">
                  <KeyRound className="w-5 h-5 sm:w-6 sm:h-6 lg:w-8 lg:h-8 shrink-0" />
                  <p className="text-xs sm:text-sm lg:text-base font-semibold text-white leading-tight">{t('features.freedom.title')}</p>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN - Auth Forms */}
          <div className="flex flex-col px-6 sm:px-8 lg:px-16 bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 overflow-y-auto relative">
            {/* Decorative blur circles */}
            <div className="fixed top-0 right-0 w-96 h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="fixed bottom-0 left-0 w-96 h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

            <div className="w-full max-w-md mx-auto my-auto py-12 relative z-10">
              {/* Tabs */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6 mt-4 h-12 bg-purple-100/50 dark:bg-gray-800/50 p-1 rounded-xl">
                  <TabsTrigger
                    value="login"
                    className="text-sm font-medium rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:text-purple-700 dark:data-[state=active]:text-purple-300 data-[state=active]:shadow-sm transition-all"
                  >
                    {t('tabs.login')}
                  </TabsTrigger>
                  <TabsTrigger
                    value="register"
                    className="text-sm font-medium rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:text-purple-700 dark:data-[state=active]:text-purple-300 data-[state=active]:shadow-sm transition-all"
                  >
                    {t('tabs.register')}
                  </TabsTrigger>
                </TabsList>

                {/* Login Form */}
                <TabsContent value="login" className="space-y-4 animate-in fade-in-50 duration-300">
                  <div className="space-y-2 mb-6">
                    <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100">
                      {t('headers.welcomeBack')}
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {t('headers.loginSubtitle')}
                    </p>
                  </div>
                  <LoginForm
                    onSuccess={() => {
                      logger.info(LogCategory.AUTH, 'Login successful');
                    }}
                  />
                </TabsContent>

                {/* Register Form */}
                <TabsContent value="register" className="space-y-4 animate-in fade-in-50 duration-300">
                  <div className="space-y-2 mb-6">
                    <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100">
                      {t('headers.getStarted')}
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {t('headers.registerSubtitle')}
                    </p>
                  </div>
                  <RegisterForm
                    onSuccess={() => {
                      logger.info(LogCategory.AUTH, 'Registration successful');
                    }}
                  />
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>

        {/* Footer - Fixed at bottom */}
        <footer className="bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-t border-purple-200/50 dark:border-purple-800/50 py-3 px-6 lg:px-8 flex-shrink-0">
          <div className="flex flex-col items-center gap-3 sm:grid sm:grid-cols-3 sm:items-center text-xs lg:text-sm">
            {/* Legal Links - Left */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-gray-600 dark:text-gray-400">
              <Link href="/legal/terms" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                {t('footer.terms')}
              </Link>
              <span className="text-gray-300 dark:text-gray-600">•</span>
              <Link href="/legal/privacy" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                {t('footer.privacy')}
              </Link>
              <span className="text-gray-300 dark:text-gray-600">•</span>
              <Link href="/legal/cookies" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors">
                {t('footer.cookies')}
              </Link>
              <span className="text-gray-300 dark:text-gray-600">•</span>
              <Link href="/legal/cookie-preferences" className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors font-medium">
                {t('footer.manageCookies')}
              </Link>
            </div>

            {/* Logo and Created by - Center */}
            <div className="flex items-center justify-center gap-3">
              {/* No Racism & No Sexual Abuse Logo */}
              <Image
                src="/icons/certifLOGONORacismNOVSS.PNG"
                alt="No Racism & No Sexual Abuse"
                width={50}
                height={50}
                className="object-contain transition-transform duration-300 hover:scale-110 cursor-pointer"
                onClick={() => setIsLogoZoomed(true)}
              />

              {/* Created and moderated by */}
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {t('footer.createdBy')}{' '}
                <a
                  href="https://www.moderering.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-purple-600 dark:text-purple-400 font-medium hover:text-purple-700 dark:hover:text-purple-300 transition-colors underline-offset-4 hover:underline"
                >
                  moderering
                </a>
              </div>
            </div>

            {/* Copyright - Right on desktop, centered on mobile */}
            <div className="flex justify-center sm:justify-end text-gray-600 dark:text-gray-400">
              {t('footer.copyright', { year: CURRENT_YEAR })}
            </div>
          </div>
        </footer>

        {/* Logo Zoom Modal */}
        {isLogoZoomed && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300"
            onClick={() => setIsLogoZoomed(false)}
          >
            <div className="relative max-w-2xl w-full p-4 animate-in zoom-in-95 duration-300">
              <Image
                src="/icons/certifLOGONORacismNOVSS.PNG"
                alt="No Racism & No Sexual Abuse"
                width={500}
                height={500}
                className="object-contain w-full h-auto rounded-xl shadow-2xl"
              />
              <button
                className="absolute top-6 right-6 text-white hover:text-gray-300 transition-colors text-4xl font-light"
                onClick={() => setIsLogoZoomed(false)}
              >
                ×
              </button>
            </div>
          </div>
        )}
      </div>
    </ShowIfNotAuthenticated>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<Loading description='Loading...' fullscreen />}>
      <AuthPageContent />
    </Suspense>
  );
}
