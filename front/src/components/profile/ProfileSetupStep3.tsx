'use client';

import { useTranslations } from 'next-intl';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { InitialProfileFormData } from '@/lib/validations/profile';
import { Heart } from 'lucide-react';
import { Control } from 'react-hook-form';

interface ProfileSetupStep3Props {
  control: Control<InitialProfileFormData>;
  isLoading: boolean;
}

export function ProfileSetupStep3({ control, isLoading }: ProfileSetupStep3Props) {
  const t = useTranslations('profileSetup.step3');

  return (
    <>
      <div className="flex items-center space-x-2 mb-3 sm:mb-4">
        <div className="p-1.5 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-md shadow-sm shadow-purple-500/20">
          <Heart className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
        </div>
        <span className="text-base sm:text-lg font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">{t('title')}</span>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 sm:mb-6">
        {t('description')}
      </p>

      <div className="space-y-4 sm:space-y-6">
        <FormField
          control={control}
          name="genderIdentity"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">{t('genderIdentity.label')}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoading}>
                <FormControl>
                  <SelectTrigger className="h-10 sm:h-12 text-sm sm:text-base w-full">
                    <SelectValue placeholder={t('genderIdentity.placeholder')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="w-full">
                  <SelectItem value="MAN" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('genderIdentity.options.man')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="WOMAN" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('genderIdentity.options.woman')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="TRANS_MAN" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('genderIdentity.options.transMan')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="TRANS_WOMAN" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('genderIdentity.options.transWoman')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="NON_BINARY" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('genderIdentity.options.nonBinary')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="GENDERFLUID" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('genderIdentity.options.genderfluid')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="AGENDER" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('genderIdentity.options.agender')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="GENDERQUEER" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('genderIdentity.options.genderqueer')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="TRAV_MALE_CROSS_DRESSER" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('genderIdentity.options.trav')}</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormDescription className="text-xs sm:text-sm text-purple-600 dark:text-purple-400">
                {t('genderIdentity.description')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="sexualOrientation"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">{t('sexualOrientation.label')}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoading}>
                <FormControl>
                  <SelectTrigger className="h-10 sm:h-12 text-sm sm:text-base w-full">
                    <SelectValue placeholder={t('sexualOrientation.placeholder')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="w-full">
                  <SelectItem value="STRAIGHT" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('sexualOrientation.options.straight')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="GAY" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('sexualOrientation.options.gay')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="LESBIAN" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('sexualOrientation.options.lesbian')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="BISEXUAL" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('sexualOrientation.options.bisexual')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="PANSEXUAL" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('sexualOrientation.options.pansexual')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="QUEER" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('sexualOrientation.options.queer')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="DEMISEXUAL" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('sexualOrientation.options.demisexual')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="ASEXUAL" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-1">{t('sexualOrientation.options.asexual')}</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormDescription className="text-xs sm:text-sm text-purple-600 dark:text-purple-400">
                {t('sexualOrientation.description')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="relationshipStatus"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">{t('relationshipStatus.label')}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoading}>
                <FormControl>
                  <SelectTrigger className="h-10 sm:h-12 text-sm sm:text-base w-full">
                    <SelectValue placeholder={t('relationshipStatus.placeholder')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="w-full">
                  <SelectItem value="SINGLE" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-shrink-0">💙</span>
                      <span className="flex-1">{t('relationshipStatus.options.single')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="COUPLE_MARRIED" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-shrink-0">💍</span>
                      <span className="flex-1">{t('relationshipStatus.options.coupleMarried')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="OPEN_RELATIONSHIP" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-shrink-0">💕</span>
                      <span className="flex-1">{t('relationshipStatus.options.openRelationship')}</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="POLYAMOROUS" className="whitespace-normal py-2">
                    <div className="flex items-center gap-2">
                      <span className="flex-shrink-0">💖</span>
                      <span className="flex-1">{t('relationshipStatus.options.polyamorous')}</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              <FormDescription className="text-xs sm:text-sm text-purple-600 dark:text-purple-400">
                {t('relationshipStatus.description')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </>
  );
}
