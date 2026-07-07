'use client';

import { useTranslations } from 'next-intl';
import { Progress } from '@/components/ui/progress';

interface ProfileSetupProgressProps {
  currentStep: number;
  totalSteps: number;
}

export function ProfileSetupProgress({ currentStep, totalSteps }: ProfileSetupProgressProps) {
  const t = useTranslations('profileSetup.progress');
  const progress = (currentStep / totalSteps) * 100;

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm text-purple-600 dark:text-purple-400 font-medium">
        <span>{t('step', { current: currentStep, total: totalSteps })}</span>
        <span>{t('complete', { percent: Math.round(progress) })}</span>
      </div>
      <Progress value={progress} className="h-2 bg-purple-100 dark:bg-purple-900/30 [&>div]:bg-gradient-to-r [&>div]:from-purple-600 [&>div]:to-indigo-600" />
    </div>
  );
}
