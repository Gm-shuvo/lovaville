'use client';

import { useTranslations } from 'next-intl';
import { Checkbox } from '@/components/ui/checkbox';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { InitialProfileFormData } from '@/lib/validations/profile';
import { LookingFor } from '@app/common/client';
import { Search, Zap } from 'lucide-react';
import { Control } from 'react-hook-form';

interface ProfileSetupStep4Props {
  control: Control<InitialProfileFormData>;
  isLoading: boolean;
}

const lookingForKeys = [
  'dontKnow',
  'loverLongTerm',
  'exploring',
  'oneNight',
  'swingers',
  'adventure',
  'hobby',
  'casualDating',
  'friends',
  'friendsBenefits',
  'kinky',
  'networking',
  'openRelationship',
  'polyamorous',
  'socialEvents',
  'travel',
  'preferNotSay',
] as const;

const lookingForValues: Record<typeof lookingForKeys[number], LookingFor> = {
  dontKnow: LookingFor.DONT_KNOW_EXPLORING,
  loverLongTerm: LookingFor.LOVER_LONG_TERM_RELATIONSHIP,
  exploring: LookingFor.EXPLORING_OPTIONS,
  oneNight: LookingFor.ONE_NIGHT_STAND,
  swingers: LookingFor.SWINGERS,
  adventure: LookingFor.ADVENTURE_PARTNERS,
  hobby: LookingFor.ACTIVITY_HOBBY_PARTNERS,
  casualDating: LookingFor.CASUAL_DATING,
  friends: LookingFor.FRIENDS,
  friendsBenefits: LookingFor.FRIENDS_WITH_BENEFITS,
  kinky: LookingFor.KINKY_GAMES_BDSM,
  networking: LookingFor.NETWORKING,
  openRelationship: LookingFor.OPEN_RELATIONSHIP,
  polyamorous: LookingFor.POLYAMOROUS_CONNECTIONS,
  socialEvents: LookingFor.SOCIAL_EVENTS,
  travel: LookingFor.TRAVEL_COMPANIONS,
  preferNotSay: LookingFor.PREFER_NOT_TO_SAY,
};

const libidoKeys = [
  'asexual',
  'veryLow',
  'low',
  'mild',
  'moderate',
  'high',
  'veryHigh',
  'deathDrive',
] as const;

const libidoValues: Record<typeof libidoKeys[number], string> = {
  asexual: 'ASEXUAL_HUMAN',
  veryLow: 'VERY_LOW_PANDA',
  low: 'LOW_SLOTH',
  mild: 'MILD_BARN_OWL',
  moderate: 'MODERATE_GOAT',
  high: 'HIGH_WHITE_TAILED_DEER',
  veryHigh: 'VERY_HIGH_BOTTLENOSE_DOLPHIN',
  deathDrive: 'DEATH_DRIVE_ANTECHINUS',
};

const libidoEmojis: Record<typeof libidoKeys[number], string> = {
  asexual: '🚫',
  veryLow: '🐼',
  low: '🦥',
  mild: '🦉',
  moderate: '🐐',
  high: '🦌',
  veryHigh: '🐬',
  deathDrive: '🐭',
};

export function ProfileSetupStep4({ control, isLoading }: ProfileSetupStep4Props) {
  const t = useTranslations('profileSetup.step4');

  return (
    <>
      <div className="flex items-center space-x-2 mb-3 sm:mb-4">
        <div className="p-1.5 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-md shadow-sm shadow-purple-500/20">
          <Search className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
        </div>
        <span className="text-base sm:text-lg font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">{t('title')}</span>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 sm:mb-6">
        {t('description')}
      </p>

      <div className="space-y-4 sm:space-y-6">
        <FormField
          control={control}
          name="lookingFor"
          render={() => (
            <FormItem>
              <FormLabel className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">{t('lookingFor.label')}</FormLabel>
              <FormDescription className="text-xs sm:text-sm text-purple-600 dark:text-purple-400">
                {t('lookingFor.description')}
              </FormDescription>
              <div className="grid grid-cols-1 sm:grid-cols-1 gap-2 sm:gap-3 mt-3 sm:mt-4">
                {lookingForKeys.map((key) => (
                  <FormField
                    key={key}
                    control={control}
                    name="lookingFor"
                    render={({ field }) => {
                      return (
                        <FormItem
                          key={key}
                          className="flex flex-row items-start space-x-3 space-y-0 rounded-lg bg-background/50 hover:bg-accent/5 transition-colors p-3 sm:p-4 border-b sm:border sm:rounded-md"
                        >
                          <FormControl>
                            <Checkbox
                              checked={field.value?.includes(lookingForValues[key])}
                              onCheckedChange={(checked) => {
                                const currentValues = field.value || [];
                                if (checked) {
                                  field.onChange([...currentValues, lookingForValues[key]]);
                                } else {
                                  field.onChange(
                                    currentValues.filter((value) => value !== lookingForValues[key])
                                  );
                                }
                              }}
                              disabled={isLoading}
                              className="h-5 w-5 sm:h-4 sm:w-4 mt-0.5 flex-shrink-0"
                            />
                          </FormControl>
                          <FormLabel className="text-sm sm:text-sm font-normal cursor-pointer flex-1 leading-relaxed">
                            {t(`lookingFor.options.${key}`)}
                          </FormLabel>
                        </FormItem>
                      );
                    }}
                  />
                ))}
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="libidoLevel"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100 flex items-center space-x-2">
                <Zap className="h-3 w-3 sm:h-4 sm:w-4 text-purple-600 dark:text-purple-400" />
                <span>{t('libido.label')}</span>
              </FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isLoading}>
                <FormControl>
                  <SelectTrigger className="h-10 sm:h-12 text-sm sm:text-base w-full">
                    <SelectValue placeholder={t('libido.placeholder')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="max-h-[60vh] w-full">
                  {libidoKeys.map((key) => (
                    <SelectItem key={key} value={libidoValues[key]} className="whitespace-normal py-3">
                      <div className="flex items-start gap-2">
                        <span className="flex-shrink-0 text-base">{libidoEmojis[key]}</span>
                        <div className="flex-1 min-w-0">
                          <div className="font-medium">{t(`libido.options.${key}.title`)}</div>
                          <div className="text-xs text-muted-foreground">{t(`libido.options.${key}.description`)}</div>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormDescription className="text-xs sm:text-sm text-purple-600 dark:text-purple-400">
                {t('libido.description')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </>
  );
}
