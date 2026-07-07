'use client';

/**
 * SubscriptionSettings Component
 * Displays subscription status and management options
 */

import { useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { useSubscription } from '@/hooks/useSubscription';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CreditCard, ExternalLink, Loader2, AlertCircle } from 'lucide-react';
import { PRICING_OPTIONS } from '@/types/subscription.types';
import { useCreatePortalSession, useSubscriptionStatus } from '@/hooks/api/usePaymentApi';

export const SubscriptionSettings = () => {
  const t = useTranslations('settings.subscription');
  const locale = useLocale();
  const { subscription, isActive, isLoading, setSubscription } = useSubscription();

  const { mutate: createPortalSession, isPending: isCreatingPortalSession } = useCreatePortalSession();
  const { refetch: refetchSubscription } = useSubscriptionStatus();

  const handleManageSubscription = () => {
    createPortalSession();
  };

  // Auto-refresh subscription when user returns to the page (after Customer Portal)
  useEffect(() => {
    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'visible') {
        const result = await refetchSubscription();
        if (result.data) {
          setSubscription(result.data);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [refetchSubscription, setSubscription]);

  if (isLoading) {
    return (
      <Card className="bg-gradient-card border-border/40 shadow-sm rounded-2xl">
        <CardHeader className="pb-4">
          <CardTitle className="flex items-center space-x-2">
            <CreditCard className="w-5 h-5" />
            <span>{t('title')}</span>
          </CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const currentPlan = subscription?.plan
    ? PRICING_OPTIONS.find((p) => p.id === subscription.plan)
    : null;

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <Card className="bg-gradient-card border-border/40 shadow-sm rounded-2xl">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center space-x-2">
          <CreditCard className="w-5 h-5" />
          <span>{t('title')}</span>
        </CardTitle>
        <CardDescription>
          {t('description')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Subscription Status */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-muted-foreground">{t('status.label')}</span>
            <Badge
              variant={isActive ? 'default' : 'secondary'}
              className={
                isActive
                  ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20'
                  : 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20'
              }
            >
              {isActive ? t('status.active') : t('status.inactive')}
            </Badge>
          </div>

          {currentPlan && (
            <>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">{t('currentPlan')}</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{currentPlan.name}</span>
                  {currentPlan.popular && (
                    <Badge variant="secondary" className="text-xs">
                      {t('popular')}
                    </Badge>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-muted-foreground">{t('price')}</span>
                <span className="text-sm font-semibold">
                  {currentPlan.price.toFixed(2)}€ {currentPlan.duration}
                </span>
              </div>

              {subscription?.currentPeriodEnd && (
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-muted-foreground">
                    {t('renewalDate')}
                  </span>
                  <span className="text-sm">{formatDate(subscription.currentPeriodEnd)}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Warning for inactive subscription */}
        {!isActive && (
          <div className="flex items-start gap-3 p-4 bg-orange-500/10 border border-orange-500/20 rounded-lg">
            <AlertCircle className="w-5 h-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-orange-600 dark:text-orange-400">
                {t('warning.title')}
              </p>
              <p className="text-xs text-orange-600/80 dark:text-orange-400/80">
                {t('warning.message')}
              </p>
            </div>
          </div>
        )}

        {/* Stripe Customer Portal Button */}
        <div className="pt-4 border-t border-border/40">
          <Button
            onClick={handleManageSubscription}
            disabled={isCreatingPortalSession}
            className="w-full"
            variant={isActive ? 'outline' : 'default'}
          >
            {isCreatingPortalSession ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                <span>{t('loading')}</span>
              </>
            ) : (
              <>
                <ExternalLink className="w-4 h-4 mr-2" />
                <span>{isActive ? t('manageSubscription') : t('subscribe')}</span>
              </>
            )}
          </Button>

          <p className="text-xs text-muted-foreground text-center mt-3">
            {isActive
              ? t('manageDescription')
              : t('subscribeDescription')}
          </p>
        </div>

        {/* Features included */}
        {isActive && (
          <div className="pt-4 border-t border-border/40">
            <h4 className="text-sm font-medium mb-3">{t('features.title')}</h4>
            <ul className="space-y-2">
              {[
                t('features.fullAccess'),
                t('features.unlimitedMessaging'),
                t('features.groupCreation'),
                t('features.prioritySupport'),
              ].map((feature, index) => (
                <li key={index} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="text-green-600 dark:text-green-400 mt-0.5">✓</span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
