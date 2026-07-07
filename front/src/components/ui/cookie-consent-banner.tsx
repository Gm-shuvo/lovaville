'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { X, Settings, Cookie } from 'lucide-react';
import {
  shouldShowConsentBanner,
  acceptAllCookies,
  rejectAllCookies,
  saveConsent,
  type CookieConsent,
  DEFAULT_CONSENT,
} from '@/lib/cookie-consent';

export const CookieConsentBanner = () => {
  const t = useTranslations('cookieConsent');
  const [isVisible, setIsVisible] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [preferences, setPreferences] = useState<CookieConsent>(DEFAULT_CONSENT);

  useEffect(() => {
    // Check if user has already made a choice
    if (shouldShowConsentBanner()) {
      setIsVisible(true);
    }
  }, []);

  const handleAcceptAll = () => {
    acceptAllCookies();
    setIsVisible(false);
  };

  const handleRejectAll = () => {
    rejectAllCookies();
    setIsVisible(false);
  };

  const handleSavePreferences = () => {
    saveConsent(preferences);
    setIsVisible(false);
  };

  const handleToggle = (category: keyof CookieConsent) => {
    if (category === 'essential') return; // Essential cannot be disabled

    setPreferences((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 sm:p-6 animate-in slide-in-from-bottom duration-500">
      <div className="max-w-6xl mx-auto bg-gradient-to-br from-purple-50/95 via-white/95 to-indigo-50/95 dark:from-purple-950/95 dark:via-gray-900/95 dark:to-indigo-950/95 backdrop-blur-xl border border-purple-200/50 dark:border-purple-800/50 rounded-2xl shadow-2xl shadow-purple-500/10">
        {!showDetails ? (
          // Compact view
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-5">
            <div className="flex items-center gap-3 flex-1">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl shrink-0 shadow-lg shadow-purple-500/30">
                <Cookie className="h-5 w-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed font-medium">
                  {t('compact.message')}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 w-full sm:w-auto sm:shrink-0">
              <Button
                onClick={handleAcceptAll}
                size="sm"
                className="flex-1 sm:flex-none bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-105"
              >
                {t('compact.accept')}
              </Button>
              <Button
                onClick={handleRejectAll}
                variant="outline"
                size="sm"
                className="flex-1 sm:flex-none border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all"
              >
                {t('compact.reject')}
              </Button>
              <Button
                onClick={() => setShowDetails(true)}
                variant="ghost"
                size="sm"
                className="flex-1 sm:flex-none text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-all"
              >
                <Settings className="h-4 w-4 mr-2" />
                {t('compact.options')}
              </Button>
            </div>
          </div>
        ) : (
          // Detailed view
          <div className="p-6 sm:p-8">
            {/* Header */}
            <div className="flex items-start justify-between mb-6 pb-6 border-b border-purple-200/50 dark:border-purple-800/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-xl shadow-lg shadow-purple-500/30">
                  <Cookie className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                    {t('detailed.title')}
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                    {t('detailed.subtitle')}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRejectAll}
                className="h-9 w-9 text-gray-500 hover:text-purple-600 hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-all rounded-xl"
                aria-label={t('detailed.closeLabel')}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Granular Cookie Controls */}
            <div className="space-y-3">
              {/* Essential Cookies */}
              <div className="flex items-start justify-between p-5 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border border-green-200/50 dark:border-green-800/50 rounded-xl shadow-sm hover:shadow-md transition-all">
                <div className="flex-1 pr-4">
                  <div className="flex items-center gap-2">
                    <h3 className="font-bold text-green-900 dark:text-green-100">
                      {t('detailed.categories.essential.title')}
                    </h3>
                    <span className="text-xs font-semibold bg-green-100 dark:bg-green-900/50 text-green-700 dark:text-green-300 px-3 py-1 rounded-full shadow-sm">
                      {t('detailed.categories.essential.badge')}
                    </span>
                  </div>
                  <p className="text-sm text-green-700 dark:text-green-300 mt-2 leading-relaxed">
                    {t('detailed.categories.essential.description')}
                  </p>
                </div>
                <Switch
                  checked={true}
                  disabled
                  className="mt-1"
                  aria-label={t('detailed.categories.essential.toggleLabel')}
                />
              </div>

              {/* Analytics Cookies */}
              <div className="flex items-start justify-between p-5 bg-white/50 dark:bg-gray-800/30 border border-purple-200/50 dark:border-purple-800/50 rounded-xl shadow-sm hover:shadow-md hover:border-purple-300 dark:hover:border-purple-700 transition-all">
                <div className="flex-1 pr-4">
                  <h3 className="font-bold text-gray-900 dark:text-gray-100">
                    {t('detailed.categories.analytics.title')}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">
                    {t('detailed.categories.analytics.description')}
                  </p>
                </div>
                <Switch
                  checked={preferences.analytics}
                  onCheckedChange={() => handleToggle('analytics')}
                  className="mt-1"
                  aria-label={t('detailed.categories.analytics.toggleLabel')}
                />
              </div>

              {/* Marketing Cookies */}
              <div className="flex items-start justify-between p-5 bg-white/50 dark:bg-gray-800/30 border border-purple-200/50 dark:border-purple-800/50 rounded-xl shadow-sm hover:shadow-md hover:border-purple-300 dark:hover:border-purple-700 transition-all">
                <div className="flex-1 pr-4">
                  <h3 className="font-bold text-gray-900 dark:text-gray-100">
                    {t('detailed.categories.marketing.title')}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mt-2 leading-relaxed">
                    {t('detailed.categories.marketing.description')}
                  </p>
                </div>
                <Switch
                  checked={preferences.marketing}
                  onCheckedChange={() => handleToggle('marketing')}
                  className="mt-1"
                  aria-label={t('detailed.categories.marketing.toggleLabel')}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-3 pt-6 border-t border-purple-200/50 dark:border-purple-800/50 mt-6">
              <Button
                onClick={handleSavePreferences}
                size="default"
                className="flex-1 sm:flex-none bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-105 font-semibold"
              >
                {t('detailed.actions.savePreferences')}
              </Button>
              <Button
                onClick={() => setShowDetails(false)}
                variant="outline"
                size="default"
                className="flex-1 sm:flex-none border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
              >
                {t('detailed.actions.back')}
              </Button>
            </div>

            {/* Footer Links */}
            <p className="text-xs text-gray-600 dark:text-gray-400 pt-4 border-t border-purple-200/50 dark:border-purple-800/50 mt-4 leading-relaxed">
              {t('detailed.footer.moreInfo')}{' '}
              <a
                href="/legal/cookies"
                className="text-purple-600 dark:text-purple-400 font-medium underline underline-offset-2 hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('detailed.footer.cookiePolicy')}
              </a>
              {' '}{t('detailed.footer.and')}{' '}
              <a
                href="/legal/privacy"
                className="text-purple-600 dark:text-purple-400 font-medium underline underline-offset-2 hover:text-purple-700 dark:hover:text-purple-300 transition-colors"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('detailed.footer.privacyPolicy')}
              </a>
              .
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
