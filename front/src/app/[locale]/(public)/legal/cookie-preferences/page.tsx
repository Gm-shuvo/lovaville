import type { Metadata } from 'next';
import { Cookie, ArrowLeft } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { generatePageMetadata } from '@/config/seo.config';
import { CookiePreferencesManager } from '@/components/legal/CookiePreferencesManager';
import { LanguageSwitcher } from '@/components/ui/language-switcher';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('cookiePreferences.metadata');

  return generatePageMetadata({
    title: t('title'),
    description: t('description'),
    path: '/legal/cookie-preferences',
    keywords: [
      'cookies',
      'préférences cookies',
      'confidentialité',
      'RGPD',
      'consentement',
      'Lovaville',
    ],
    noIndex: false,
  });
}

export default async function CookiePreferencesPage() {
  const t = await getTranslations('cookiePreferences');

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 py-12 px-4 sm:px-6 lg:px-8">
      {/* Language Switcher - Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>

      {/* Decorative blur circles */}
      <div className="fixed top-0 right-0 w-96 h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-96 h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="mx-auto max-w-4xl relative z-10">
        {/* Back to Home Button */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-purple-700 dark:text-purple-300 hover:text-purple-900 dark:hover:text-purple-100 transition-all mb-8 group bg-white/50 dark:bg-gray-800/50 backdrop-blur-sm px-4 py-2 rounded-lg border border-purple-200/50 dark:border-purple-800/50 hover:shadow-md"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          {t('backToHome')}
        </Link>

        {/* Header */}
        <div className="text-center mb-10">
          <div className="flex justify-center mb-6">
            <div className="p-4 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl shadow-lg shadow-purple-500/30">
              <Cookie className="h-10 w-10 text-white" />
            </div>
          </div>
          <h1 className="text-5xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent mb-4">
            {t('title')}
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            {t('subtitle')}
          </p>
        </div>

        {/* Client Component */}
        <CookiePreferencesManager />

        {/* Footer Links */}
        <div className="mt-10 pt-8 border-t border-purple-200/50 dark:border-purple-800/50 text-center">
          <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">
            {t('footer.moreInfo')}{' '}
            <Link
              href="/legal/cookies"
              className="text-purple-600 dark:text-purple-400 font-medium underline underline-offset-2 hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
            >
              {t('footer.cookiePolicy')}
            </Link>
            {' '}{t('footer.and')}{' '}
            <Link
              href="/legal/privacy"
              className="text-purple-600 dark:text-purple-400 font-medium underline underline-offset-2 hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
            >
              {t('footer.privacyPolicy')}
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
