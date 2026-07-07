'use client';

import { useTranslations } from 'next-intl';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { InitialProfileFormData } from '@/lib/validations/profile';
import { User } from 'lucide-react';
import { Control } from 'react-hook-form';

interface ProfileSetupStep1Props {
  control: Control<InitialProfileFormData>;
  isLoading: boolean;
}

export function ProfileSetupStep1({ control, isLoading }: ProfileSetupStep1Props) {
  const t = useTranslations('profileSetup.step1');

  return (
    <>
      <div className="flex items-center space-x-2 mb-3 sm:mb-4">
        <div className="p-1.5 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-md shadow-sm shadow-purple-500/20">
          <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
        </div>
        <span className="text-base sm:text-lg font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">{t('title')}</span>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 sm:mb-6">
        {t('description')}
      </p>

      <FormField
        control={control}
        name="bio"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">{t('bio.label')}</FormLabel>
            <FormControl>
              <Textarea
                placeholder={t('bio.placeholder')}
                className="min-h-28 sm:min-h-32 text-sm sm:text-base resize-none border-purple-200 dark:border-purple-800 focus-visible:ring-purple-500 focus-visible:border-purple-500"
                disabled={isLoading}
                {...field}
              />
            </FormControl>
            <FormDescription className="text-xs sm:text-sm text-purple-600 dark:text-purple-400">
              {t('bio.description')}
            </FormDescription>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}
