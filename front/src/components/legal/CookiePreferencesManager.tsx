'use client';

import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle, Info } from 'lucide-react';
import {
  getConsent,
  saveConsent,
  clearConsent,
  type CookieConsent,
  DEFAULT_CONSENT,
} from '@/lib/cookie-consent';

export const CookiePreferencesManager = () => {
  const t = useTranslations('cookiePreferences');
  const locale = useLocale();
  const [preferences, setPreferences] = useState<CookieConsent>(DEFAULT_CONSENT);
  const [saved, setSaved] = useState(false);
  const [consentInfo, setConsentInfo] = useState<string>('');

  useEffect(() => {
    // Load current preferences
    const currentConsent = getConsent();
    if (currentConsent) {
      setPreferences(currentConsent.consent);
      const formattedDate = new Date(currentConsent.timestamp).toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US');
      setConsentInfo(t('infoLastModified', { date: formattedDate }));
    } else {
      setConsentInfo(t('infoNoPreferences'));
    }
  }, [t, locale]);

  const handleToggle = (category: keyof CookieConsent) => {
    if (category === 'essential') return; // Essential cannot be disabled

    setPreferences((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
    setSaved(false);
  };

  const handleSave = () => {
    saveConsent(preferences);
    setSaved(true);
    const formattedDate = new Date().toLocaleString(locale === 'fr' ? 'fr-FR' : 'en-US');
    setConsentInfo(t('infoLastModified', { date: formattedDate }));

    // Reset saved indicator after 3 seconds
    setTimeout(() => setSaved(false), 3000);
  };

  const handleAcceptAll = () => {
    setPreferences({
      essential: true,
      analytics: true,
      marketing: true,
    });
    setSaved(false);
  };

  const handleRejectAll = () => {
    setPreferences({
      essential: true,
      analytics: false,
      marketing: false,
    });
    setSaved(false);
  };

  const handleReset = () => {
    if (confirm(t('confirmReset'))) {
      clearConsent();
      setPreferences(DEFAULT_CONSENT);
      setConsentInfo(t('infoPreferencesReset'));
      setSaved(false);
    }
  };

  return (
    <>
      {/* Success Alert */}
      {saved && (
        <Alert className="mb-6 bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/50 dark:to-emerald-950/50 border-green-300 dark:border-green-700 rounded-xl shadow-lg shadow-green-500/10 animate-in slide-in-from-top duration-300">
          <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
          <AlertDescription className="text-green-800 dark:text-green-200 font-medium ml-2">
            {t('successAlert')}
          </AlertDescription>
        </Alert>
      )}

      {/* Info Alert */}
      <Alert className="mb-6 bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/50 dark:to-indigo-950/50 border-purple-200 dark:border-purple-800 rounded-xl shadow-sm">
        <Info className="h-5 w-5 text-purple-600 dark:text-purple-400" />
        <AlertDescription className="text-purple-800 dark:text-purple-200 ml-2">
          {consentInfo}
        </AlertDescription>
      </Alert>

      {/* Cookie Categories */}
      <div className="space-y-5 mb-8">
        {/* Essential Cookies */}
        <Card className="border-green-200 dark:border-green-800 bg-gradient-to-br from-green-50/50 to-emerald-50/50 dark:from-green-950/30 dark:to-emerald-950/30 shadow-lg shadow-green-500/5 hover:shadow-xl hover:shadow-green-500/10 transition-all duration-300 rounded-2xl overflow-hidden">
          <CardHeader className="pb-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-xl font-bold text-green-900 dark:text-green-100">{t('categories.essential.title')}</CardTitle>
                  <span className="text-xs font-semibold bg-gradient-to-r from-green-100 to-emerald-100 dark:from-green-900/50 dark:to-emerald-900/50 text-green-700 dark:text-green-300 px-3 py-1.5 rounded-full shadow-sm border border-green-200 dark:border-green-800">
                    {t('categories.essential.badge')}
                  </span>
                </div>
                <CardDescription className="mt-3 text-green-700 dark:text-green-300 leading-relaxed">
                  {t('categories.essential.description')}
                </CardDescription>
              </div>
              <Switch
                checked={true}
                disabled
                className="ml-4"
                aria-label={t('categories.essential.toggleLabel')}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="text-sm text-green-700 dark:text-green-300 space-y-2 bg-white/50 dark:bg-gray-900/30 p-4 rounded-xl border border-green-200/50 dark:border-green-800/50">
              <li className="flex items-start gap-2">
                <span className="text-green-500 dark:text-green-400 mt-0.5">•</span>
                <span>{t('categories.essential.cookies.refreshToken')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 dark:text-green-400 mt-0.5">•</span>
                <span>{t('categories.essential.cookies.authStore')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 dark:text-green-400 mt-0.5">•</span>
                <span>{t('categories.essential.cookies.stripe')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-green-500 dark:text-green-400 mt-0.5">•</span>
                <span>{t('categories.essential.cookies.duration')}</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* Analytics Cookies */}
        <Card className="border-purple-200 dark:border-purple-800 bg-gradient-to-br from-purple-50/30 to-indigo-50/30 dark:from-purple-950/20 dark:to-indigo-950/20 shadow-lg shadow-purple-500/5 hover:shadow-xl hover:shadow-purple-500/10 hover:border-purple-300 dark:hover:border-purple-700 transition-all duration-300 rounded-2xl overflow-hidden">
          <CardHeader className="pb-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-xl font-bold text-purple-900 dark:text-purple-100">{t('categories.analytics.title')}</CardTitle>
                <CardDescription className="mt-3 text-gray-700 dark:text-gray-300 leading-relaxed">
                  {t('categories.analytics.description')}
                </CardDescription>
              </div>
              <Switch
                checked={preferences.analytics}
                onCheckedChange={() => handleToggle('analytics')}
                className="ml-4"
                aria-label={t('categories.analytics.toggleLabel')}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-2 bg-white/50 dark:bg-gray-900/30 p-4 rounded-xl border border-purple-200/50 dark:border-purple-800/50">
              <li className="flex items-start gap-2">
                <span className="text-purple-500 dark:text-purple-400 mt-0.5">•</span>
                <span>{t('categories.analytics.cookies.ga')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-500 dark:text-purple-400 mt-0.5">•</span>
                <span>{t('categories.analytics.cookies.gid')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-500 dark:text-purple-400 mt-0.5">•</span>
                <span>{t('categories.analytics.cookies.gat')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-500 dark:text-purple-400 mt-0.5">•</span>
                <span>{t('categories.analytics.cookies.duration')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-purple-500 dark:text-purple-400 mt-0.5">•</span>
                <span>{t('categories.analytics.cookies.ipAnonymization')}</span>
              </li>
            </ul>
          </CardContent>
        </Card>

        {/* Marketing Cookies */}
        <Card className="border-purple-200 dark:border-purple-800 bg-gradient-to-br from-purple-50/30 to-indigo-50/30 dark:from-purple-950/20 dark:to-indigo-950/20 shadow-lg shadow-purple-500/5 hover:shadow-xl hover:shadow-purple-500/10 hover:border-purple-300 dark:hover:border-purple-700 transition-all duration-300 rounded-2xl overflow-hidden">
          <CardHeader className="pb-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <CardTitle className="text-xl font-bold text-purple-900 dark:text-purple-100">{t('categories.marketing.title')}</CardTitle>
                <CardDescription className="mt-3 text-gray-700 dark:text-gray-300 leading-relaxed">
                  {t('categories.marketing.description')}
                </CardDescription>
              </div>
              <Switch
                checked={preferences.marketing}
                onCheckedChange={() => handleToggle('marketing')}
                className="ml-4"
                aria-label={t('categories.marketing.toggleLabel')}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <p className="text-sm text-gray-600 dark:text-gray-400 bg-white/50 dark:bg-gray-900/30 p-4 rounded-xl border border-purple-200/50 dark:border-purple-800/50 italic">
              {t('categories.marketing.noCookies')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        <Button
          onClick={handleSave}
          size="lg"
          className="flex-1 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-105 font-semibold text-base"
        >
          {t('actions.savePreferences')}
        </Button>
        <Button
          onClick={handleAcceptAll}
          variant="outline"
          size="lg"
          className="flex-1 sm:flex-none border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
        >
          {t('actions.acceptAll')}
        </Button>
        <Button
          onClick={handleRejectAll}
          variant="outline"
          size="lg"
          className="flex-1 sm:flex-none border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
        >
          {t('actions.rejectAll')}
        </Button>
      </div>

      {/* Reset Button */}
      <div className="text-center pb-4">
        <Button
          onClick={handleReset}
          variant="ghost"
          size="sm"
          className="text-gray-500 hover:text-purple-600 dark:text-gray-400 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all rounded-lg"
        >
          {t('actions.reset')}
        </Button>
      </div>
    </>
  );
};
