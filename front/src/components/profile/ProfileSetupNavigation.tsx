'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Check, Loader2 } from 'lucide-react';

interface ProfileSetupNavigationProps {
  currentStep: number;
  totalSteps: number;
  isLoading: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

export function ProfileSetupNavigation({
  currentStep,
  totalSteps,
  isLoading,
  onPrevious,
  onNext,
  onSubmit,
}: ProfileSetupNavigationProps) {
  const t = useTranslations('profileSetup.navigation');
  const isLastStep = currentStep === totalSteps;

  return (
    <div className="flex flex-col sm:flex-row gap-3 sm:justify-between">
      <Button
        type="button"
        variant="outline"
        onClick={onPrevious}
        disabled={currentStep === 1 || isLoading}
        className="h-12 sm:w-auto w-full order-2 sm:order-1 border-2 border-purple-300 dark:border-purple-700 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-all font-semibold"
      >
        {t('previous')}
      </Button>

      <div className="flex gap-3 order-1 sm:order-2">
        {!isLastStep ? (
          <Button
            type="button"
            onClick={onNext}
            disabled={isLoading}
            className="h-12 flex-1 sm:w-auto bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-105 font-semibold"
          >
            {t('nextStep')}
          </Button>
        ) : (
          <Button
            type="button"
            onClick={onSubmit}
            disabled={isLoading}
            className="h-12 flex-1 sm:w-auto bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-105 font-semibold"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                {t('creatingProfile')}
              </>
            ) : (
              <>
                <Check className="mr-2 h-5 w-5" />
                {t('completeProfile')}
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
