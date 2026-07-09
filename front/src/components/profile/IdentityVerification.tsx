'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCreateVerificationSession } from '@/hooks/api/useUserApi';
import { BadgeCheck, Clock, Loader2, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, useMemo } from 'react';
import { toast } from 'sonner';

interface IdentityVerificationProps {
  isOwnProfile: boolean;
  identityVerified?: boolean;
  userCreatedAt?: string | Date;
}

export const IdentityVerification = ({
  isOwnProfile,
  identityVerified = false,
  userCreatedAt
}: IdentityVerificationProps) => {
  const t = useTranslations('profile.verification');
  const [isRedirecting, setIsRedirecting] = useState(false);
  const createSessionMutation = useCreateVerificationSession();

  const isVerified = identityVerified;

  const deadlineInfo = useMemo(() => {
    if (isVerified || !userCreatedAt) return null;

    const createdAt = new Date(userCreatedAt);
    const now = new Date();
    const daysSinceCreation = Math.floor((now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24));
    const daysRemaining = Math.max(0, 7 - daysSinceCreation);

    let urgencyLevel: 'normal' | 'warning' | 'critical' | 'expired' = 'normal';
    let bgColor = 'from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30';
    let borderColor = 'border-purple-200/50 dark:border-purple-800/50';
    let textColor = 'text-purple-600 dark:text-purple-400';
    let badgeBg = 'bg-purple-100 dark:bg-purple-900/50';
    let badgeTextColor = 'text-purple-700 dark:text-purple-300';

    if (daysRemaining === 0) {
      urgencyLevel = 'expired';
      bgColor = 'from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30';
      borderColor = 'border-red-200/50 dark:border-red-800/50';
      textColor = 'text-red-600 dark:text-red-400';
      badgeBg = 'bg-red-100 dark:bg-red-900/50';
      badgeTextColor = 'text-red-700 dark:text-red-300';
    } else if (daysRemaining === 1) {
      urgencyLevel = 'critical';
      bgColor = 'from-red-50 to-orange-50 dark:from-red-950/30 dark:to-orange-950/30';
      borderColor = 'border-red-200/50 dark:border-red-800/50';
      textColor = 'text-red-600 dark:text-red-400';
      badgeBg = 'bg-red-100 dark:bg-red-900/50';
      badgeTextColor = 'text-red-700 dark:text-red-300';
    } else if (daysRemaining <= 3) {
      urgencyLevel = 'warning';
      bgColor = 'from-yellow-50 to-amber-50 dark:from-yellow-950/30 dark:to-amber-950/30';
      borderColor = 'border-yellow-200/50 dark:border-yellow-800/50';
      textColor = 'text-yellow-600 dark:text-yellow-400';
      badgeBg = 'bg-yellow-100 dark:bg-yellow-900/50';
      badgeTextColor = 'text-yellow-700 dark:text-yellow-300';
    }

    return {
      daysRemaining,
      urgencyLevel,
      bgColor,
      borderColor,
      textColor,
      badgeBg,
      badgeTextColor
    };
  }, [isVerified, userCreatedAt]);

  const handleStartVerification = async () => {
    try {
      setIsRedirecting(true);

      // TODO: Stripe Identity integration
      // Redirect back to profile page (similar to payment flow)
      // const returnUrl = `${window.location.origin}/profile`;
      // const response = await createSessionMutation.mutateAsync({ returnUrl });

      // Redirect to Stripe Identity verification page
      // if (response.url) {
      //   window.location.href = response.url;
      // } else {
      //   throw new Error('No verification URL received');
      // }

      // Temporary redirect to validation page
      window.location.href = '/validation';
    } catch (error) {
      console.error('Error starting verification:', error);
      toast.error(t('errorStarting'));
      setIsRedirecting(false);
    }
  };

  // Don't show on other users' profiles or if already verified
  if (!isOwnProfile || isVerified) {
    return null;
  }

  const bgColor = deadlineInfo?.bgColor || 'from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30';
  const borderColor = deadlineInfo?.borderColor || 'border-purple-200/50 dark:border-purple-800/50';
  const textColor = deadlineInfo?.textColor || 'text-purple-600 dark:text-purple-400';
  const badgeBg = deadlineInfo?.badgeBg || 'bg-purple-100 dark:bg-purple-900/50';
  const badgeTextColor = deadlineInfo?.badgeTextColor || 'text-purple-700 dark:text-purple-300';

  const getDeadlineMessage = () => {
    if (!deadlineInfo) return null;

    const { daysRemaining, urgencyLevel } = deadlineInfo;

    if (urgencyLevel === 'expired') {
      return t('unverified.deadline.expired');
    } else if (urgencyLevel === 'critical') {
      return t('unverified.deadline.critical');
    } else if (urgencyLevel === 'warning') {
      return t('unverified.deadline.warning', { days: daysRemaining });
    } else if (daysRemaining <= 7) {
      return t('unverified.deadline.daysLeft', { days: daysRemaining });
    }
    return null;
  };

  return (
    <Card className={`bg-gradient-to-br ${bgColor} backdrop-blur-xl ${borderColor} shadow-lg hover:shadow-xl transition-all duration-300 rounded-2xl overflow-hidden border-2`}>
      <CardContent className='p-5'>
        <div className='flex flex-col gap-3'>
          <div className='flex items-center justify-between gap-3'>
            <div className='flex items-center gap-3 flex-1 min-w-0'>
              <div className={`relative p-2.5 ${badgeBg} rounded-xl flex-shrink-0 shadow-sm`}>
                <BadgeCheck className={`h-6 w-6 ${textColor}`} />
                <div className='absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-purple-500 rounded-full animate-pulse'></div>
              </div>
              <div className='flex-1 min-w-0'>
                <h3 className={`font-bold ${badgeTextColor} text-base sm:text-lg tracking-tight leading-tight`}>
                  {t('unverified.title')}
                </h3>
                <p className={`text-xs sm:text-sm ${textColor} leading-snug mt-0.5`}>
                  {t('unverified.subtitle')}
                </p>
                <p className={`text-xs ${textColor} opacity-75 italic mt-0.5`}>
                  {t('unverified.deadline.weekReminder')}
                </p>
              </div>
            </div>
            <Button
              onClick={handleStartVerification}
              disabled={createSessionMutation.isPending || isRedirecting}
              className='bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-600 hover:from-purple-700 hover:via-purple-800 hover:to-indigo-700 text-white font-bold shadow-lg hover:shadow-xl transition-all duration-300 rounded-xl px-5 py-2.5 text-sm whitespace-nowrap flex-shrink-0 transform hover:scale-105'
            >
              {createSessionMutation.isPending || isRedirecting ? (
                <>
                  <Loader2 className='mr-1.5 h-4 w-4 animate-spin' />
                  <span className='hidden sm:inline'>{t('unverified.button.loading')}</span>
                </>
              ) : (
                <>
                  <BadgeCheck className='mr-1.5 h-4 w-4' />
                  <span className='hidden sm:inline'>{t('unverified.button.start')}</span>
                  <span className='sm:hidden'>Vérifier</span>
                </>
              )}
            </Button>
          </div>

          {deadlineInfo && (
            <div className={`relative flex items-center gap-2.5 px-3 py-2 ${badgeBg} rounded-lg border-l-4 ${
              deadlineInfo.urgencyLevel === 'expired' || deadlineInfo.urgencyLevel === 'critical'
                ? 'border-red-500'
                : deadlineInfo.urgencyLevel === 'warning'
                ? 'border-yellow-500'
                : 'border-purple-500'
            } shadow-sm`}>
              <div className={`p-1.5 ${
                deadlineInfo.urgencyLevel === 'expired' || deadlineInfo.urgencyLevel === 'critical'
                  ? 'bg-red-500/20'
                  : deadlineInfo.urgencyLevel === 'warning'
                  ? 'bg-yellow-500/20'
                  : 'bg-purple-500/20'
              } rounded-md`}>
                <Clock className={`h-4 w-4 ${textColor} flex-shrink-0 ${
                  deadlineInfo.urgencyLevel === 'expired' || deadlineInfo.urgencyLevel === 'critical'
                    ? 'animate-pulse'
                    : ''
                }`} />
              </div>
              <span className={`text-xs sm:text-sm font-semibold ${badgeTextColor} flex-1`}>
                {getDeadlineMessage()}
              </span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};
