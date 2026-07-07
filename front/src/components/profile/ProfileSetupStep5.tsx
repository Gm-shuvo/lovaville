'use client';

import { useTranslations } from 'next-intl';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { InitialProfileFormData } from '@/lib/validations/profile';
import { Shield, X, Check, ChevronsUpDown } from 'lucide-react';
import { Control } from 'react-hook-form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ProfileSetupStep5Props {
  control: Control<InitialProfileFormData>;
  isLoading: boolean;
}

const messagePermissionKeys = [
  'everyone',
  'men',
  'women',
  'transMen',
  'transWomen',
  'nonBinary',
  'genderfluid',
  'agender',
  'genderqueer',
  'trav',
  'none',
] as const;

type MessagePermissionValue = 'EVERYONE' | 'MAN' | 'WOMAN' | 'TRANS_MAN' | 'TRANS_WOMAN' | 'NON_BINARY' | 'GENDERFLUID' | 'AGENDER' | 'GENDERQUEER' | 'TRAV_MALE_CROSS_DRESSER' | 'NONE';

const messagePermissionValues: Record<typeof messagePermissionKeys[number], MessagePermissionValue> = {
  everyone: 'EVERYONE',
  men: 'MAN',
  women: 'WOMAN',
  transMen: 'TRANS_MAN',
  transWomen: 'TRANS_WOMAN',
  nonBinary: 'NON_BINARY',
  genderfluid: 'GENDERFLUID',
  agender: 'AGENDER',
  genderqueer: 'GENDERQUEER',
  trav: 'TRAV_MALE_CROSS_DRESSER',
  none: 'NONE',
};

const additionalPrivacyFields: Array<{
  name: keyof InitialProfileFormData;
  labelKey: string;
  descriptionKey: string;
}> = [
  { name: 'showLocation', labelKey: 'showLocation.label', descriptionKey: 'showLocation.description' },
  { name: 'showAge', labelKey: 'showAge.label', descriptionKey: 'showAge.description' },
  { name: 'showOnlineStatus', labelKey: 'showOnlineStatus.label', descriptionKey: 'showOnlineStatus.description' },
];

const profileDisplayFields: Array<{
  name: keyof InitialProfileFormData;
  labelKey: string;
  descriptionKey: string;
}> = [
  { name: 'showGenderIdentity', labelKey: 'showGenderIdentity.label', descriptionKey: 'showGenderIdentity.description' },
  { name: 'showSexualOrientation', labelKey: 'showSexualOrientation.label', descriptionKey: 'showSexualOrientation.description' },
  { name: 'showRelationshipStatus', labelKey: 'showRelationshipStatus.label', descriptionKey: 'showRelationshipStatus.description' },
  { name: 'showLookingFor', labelKey: 'showLookingFor.label', descriptionKey: 'showLookingFor.description' },
  { name: 'showLibidoLevel', labelKey: 'showLibidoLevel.label', descriptionKey: 'showLibidoLevel.description' },
];

export function ProfileSetupStep5({ control, isLoading }: ProfileSetupStep5Props) {
  const t = useTranslations('profileSetup.step5');

  return (
    <>
      <div className="flex items-center space-x-2 mb-3 sm:mb-4">
        <div className="p-1.5 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-md shadow-sm shadow-purple-500/20">
          <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
        </div>
        <span className="text-base sm:text-lg font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">{t('title')}</span>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 sm:mb-6">
        {t('description')}
      </p>

      <div className="space-y-4 sm:space-y-6">
        <FormField
          control={control}
          name="allowMessagesFrom"
          render={({ field }) => {
            const selectedValues = field.value || [];
            const selectedKeys = messagePermissionKeys.filter((key) =>
              selectedValues.includes(messagePermissionValues[key])
            );

            return (
              <FormItem>
                <FormLabel className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">
                  {t('allowMessagesFrom.label')}
                </FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button
                        variant="outline"
                        role="combobox"
                        disabled={isLoading}
                        className={cn(
                          'w-full justify-between text-left font-normal h-auto min-h-[44px] sm:min-h-[40px]',
                          !selectedKeys.length && 'text-muted-foreground'
                        )}
                      >
                        <div className="flex flex-wrap gap-1.5 flex-1 pr-2">
                          {selectedKeys.length > 0 ? (
                            selectedKeys.map((key) => (
                              <Badge
                                key={key}
                                variant="secondary"
                                className="bg-purple-100 text-purple-900 dark:bg-purple-900/30 dark:text-purple-100 hover:bg-purple-200 dark:hover:bg-purple-900/50"
                              >
                                {t(`allowMessagesFrom.options.${key}.title`)}
                                <span
                                  role="button"
                                  tabIndex={0}
                                  className="ml-1 hover:bg-purple-300 dark:hover:bg-purple-800 rounded-full p-0.5 cursor-pointer inline-flex items-center"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const value = messagePermissionValues[key];
                                    field.onChange(selectedValues.filter((v) => v !== value));
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.stopPropagation();
                                      e.preventDefault();
                                      const value = messagePermissionValues[key];
                                      field.onChange(selectedValues.filter((v) => v !== value));
                                    }
                                  }}
                                >
                                  <X className="h-3 w-3" />
                                </span>
                              </Badge>
                            ))
                          ) : (
                            <span className="text-sm">{t('allowMessagesFrom.placeholder') || 'Sélectionnez qui peut vous envoyer des messages...'}</span>
                          )}
                        </div>
                        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-full p-0" align="start">
                    <Command>
                      <CommandInput placeholder={t('allowMessagesFrom.searchPlaceholder') || 'Rechercher...'} className="h-9" />
                      <CommandEmpty>{t('allowMessagesFrom.noResults') || 'Aucun résultat trouvé.'}</CommandEmpty>
                      <CommandGroup className="max-h-64 overflow-auto">
                        {messagePermissionKeys.map((key) => {
                          const value = messagePermissionValues[key];
                          const isSelected = (selectedValues as MessagePermissionValue[]).includes(value);
                          return (
                            <CommandItem
                              key={key}
                              value={key}
                              onSelect={() => {
                                if (isSelected) {
                                  field.onChange(selectedValues.filter((v) => v !== value));
                                } else {
                                  // Si "Tout le monde" ou "Personne" est sélectionné, ne garder que cette option
                                  if (value === 'EVERYONE' || value === 'NONE') {
                                    field.onChange([value]);
                                  }
                                  // Si on sélectionne autre chose, retirer "Tout le monde" et "Personne"
                                  else {
                                    const newValues = selectedValues.filter((v) => v !== 'EVERYONE' && v !== 'NONE');
                                    field.onChange([...newValues, value]);
                                  }
                                }
                              }}
                              className="cursor-pointer"
                            >
                              <div className="flex items-center gap-2 flex-1">
                                <div
                                  className={cn(
                                    'flex h-4 w-4 items-center justify-center rounded-sm border border-primary',
                                    isSelected
                                      ? 'bg-primary text-primary-foreground'
                                      : 'opacity-50 [&_svg]:invisible'
                                  )}
                                >
                                  <Check className="h-3 w-3" />
                                </div>
                                <div className="flex-1">
                                  <div className="font-medium text-sm">
                                    {t(`allowMessagesFrom.options.${key}.title`)}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {t(`allowMessagesFrom.options.${key}.description`)}
                                  </div>
                                </div>
                              </div>
                            </CommandItem>
                          );
                        })}
                      </CommandGroup>
                    </Command>
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            );
          }}
        />

        <div className="space-y-3 sm:space-y-4">
          <Label className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">{t('additionalPrivacy.label')}</Label>

          <div className="space-y-2 sm:space-y-3">
            {additionalPrivacyFields.map(({ name, labelKey, descriptionKey }) => (
              <FormField
                key={name}
                control={control}
                name={name}
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg bg-background/50 hover:bg-accent/5 transition-colors p-3 sm:p-4 border-b sm:border sm:rounded-md">
                    <div className="space-y-0.5 flex-1 mr-2">
                      <FormLabel className="text-sm sm:text-base cursor-pointer">
                        {t(`additionalPrivacy.${labelKey}`)}
                      </FormLabel>
                      <FormDescription className="text-xs sm:text-sm">
                        {t(`additionalPrivacy.${descriptionKey}`)}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value as boolean}
                        onCheckedChange={field.onChange}
                        disabled={isLoading}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            ))}
          </div>
        </div>

        <div className="space-y-3 sm:space-y-4">
          <Label className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">{t('profileDisplay.label')}</Label>
          <p className="text-xs sm:text-sm text-purple-600 dark:text-purple-400">
            {t('profileDisplay.description')}
          </p>

          <div className="space-y-2 sm:space-y-3">
            {profileDisplayFields.map(({ name, labelKey, descriptionKey }) => (
              <FormField
                key={name}
                control={control}
                name={name}
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg bg-background/50 hover:bg-accent/5 transition-colors p-3 sm:p-4 border-b sm:border sm:rounded-md">
                    <div className="space-y-0.5 flex-1 mr-2">
                      <FormLabel className="text-sm sm:text-base cursor-pointer">
                        {t(`profileDisplay.${labelKey}`)}
                      </FormLabel>
                      <FormDescription className="text-xs sm:text-sm">
                        {t(`profileDisplay.${descriptionKey}`)}
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value as boolean}
                        onCheckedChange={field.onChange}
                        disabled={isLoading}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
