'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { UpdateProfileFormData } from '@/lib/validations/profile';
import { Eye, Heart, MapPin, Shield, User, Users, Zap, X, Check, ChevronsUpDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Control, Controller } from 'react-hook-form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type PrivacySettingsSectionProps = {
  control: Control<UpdateProfileFormData>;
};

export function PrivacySettingsSection({ control }: PrivacySettingsSectionProps) {
  const t = useTranslations('settings.privacy');

  return (
    <div className='space-y-4 sm:space-y-6'>
      <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
        <CardHeader className='pb-4'>
          <CardTitle className='flex items-center space-x-2'>
            <Shield className='w-5 h-5' />
            <span>{t('title')}</span>
            </CardTitle>
            <CardDescription>
            {t('description')}
            </CardDescription>
          </CardHeader>
        <CardContent className='space-y-6'>
          <div className='space-y-4'>
              <h4 className='font-medium'>{t('informationVisibility.title')}</h4>

              {[
                { key: 'showLocation' as const, labelKey: 'showLocation', icon: MapPin },
                { key: 'showAge' as const, labelKey: 'showAge', icon: User },
                { key: 'showGenderIdentity' as const, labelKey: 'showGenderIdentity', icon: Heart },
                { key: 'showSexualOrientation' as const, labelKey: 'showSexualOrientation', icon: Heart },
                { key: 'showRelationshipStatus' as const, labelKey: 'showRelationshipStatus', icon: Users },
                { key: 'showLookingFor' as const, labelKey: 'showLookingFor', icon: Eye },
                { key: 'showLibidoLevel' as const, labelKey: 'showLibidoLevel', icon: Zap },
              ].map((setting) => {
                const IconComponent = setting.icon;
                return (
                  <Controller
                    key={setting.key}
                    name={setting.key}
                    control={control}
                    render={({ field }) => (
                      <div className='flex items-center justify-between'>
                        <div className='flex items-center space-x-3'>
                          <IconComponent className='w-4 h-4 text-muted-foreground' />
                          <Label className='text-sm'>{t(`informationVisibility.${setting.labelKey}`)}</Label>
                        </div>
                        <Switch
                          checked={field.value ?? (setting.key !== 'showLibidoLevel')}
                          onCheckedChange={field.onChange}
                        />
                      </div>
                    )}
                  />
                );
              })}
            </div>

            <Separator />

            <div className='space-y-4'>
              <h4 className='font-medium'>{t('communication.title')}</h4>

              <Controller
                name='allowMessagesFrom'
                control={control}
                render={({ field }) => {
                  type MessagePermissionValue = 'EVERYONE' | 'MAN' | 'WOMAN' | 'TRANS_MAN' | 'TRANS_WOMAN' | 'NON_BINARY' | 'GENDERFLUID' | 'AGENDER' | 'GENDERQUEER' | 'TRAV_MALE_CROSS_DRESSER' | 'NONE';

                  const messageOptions: Array<{ value: MessagePermissionValue; labelKey: string }> = [
                    { value: 'EVERYONE', labelKey: 'everyone' },
                    { value: 'MAN', labelKey: 'man' },
                    { value: 'WOMAN', labelKey: 'woman' },
                    { value: 'TRANS_MAN', labelKey: 'transMan' },
                    { value: 'TRANS_WOMAN', labelKey: 'transWoman' },
                    { value: 'NON_BINARY', labelKey: 'nonBinary' },
                    { value: 'GENDERFLUID', labelKey: 'genderfluid' },
                    { value: 'AGENDER', labelKey: 'agender' },
                    { value: 'GENDERQUEER', labelKey: 'genderqueer' },
                    { value: 'TRAV_MALE_CROSS_DRESSER', labelKey: 'travMale' },
                    { value: 'NONE', labelKey: 'none' },
                  ];

                  const selectedValues = (field.value || []) as MessagePermissionValue[];
                  const selectedOptions = messageOptions.filter((opt) =>
                    selectedValues.includes(opt.value)
                  );

                  return (
                    <div className='space-y-3'>
                      <Label className='text-sm font-medium'>{t('communication.allowMessagesFrom.label')}</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant='outline'
                            role='combobox'
                            className={cn(
                              'w-full justify-between text-left font-normal h-auto min-h-[44px]',
                              !selectedOptions.length && 'text-muted-foreground'
                            )}
                          >
                            <div className='flex flex-wrap gap-1.5 flex-1 pr-2'>
                              {selectedOptions.length > 0 ? (
                                selectedOptions.map((option) => (
                                  <Badge
                                    key={option.value}
                                    variant='secondary'
                                    className='bg-purple-100 text-purple-900 dark:bg-purple-900/30 dark:text-purple-100 hover:bg-purple-200 dark:hover:bg-purple-900/50'
                                  >
                                    {t(`communication.allowMessagesFrom.options.${option.labelKey}`)}
                                    <span
                                      role='button'
                                      tabIndex={0}
                                      className='ml-1 hover:bg-purple-300 dark:hover:bg-purple-800 rounded-full p-0.5 cursor-pointer inline-flex items-center'
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        field.onChange(selectedValues.filter((v) => v !== option.value));
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                          e.stopPropagation();
                                          e.preventDefault();
                                          field.onChange(selectedValues.filter((v) => v !== option.value));
                                        }
                                      }}
                                    >
                                      <X className='h-3 w-3' />
                                    </span>
                                  </Badge>
                                ))
                              ) : (
                                <span className='text-sm'>Sélectionnez...</span>
                              )}
                            </div>
                            <ChevronsUpDown className='h-4 w-4 shrink-0 opacity-50' />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className='w-full p-0' align='start'>
                          <Command>
                            <CommandInput placeholder='Rechercher...' className='h-9' />
                            <CommandEmpty>Aucun résultat.</CommandEmpty>
                            <CommandGroup className='max-h-64 overflow-auto'>
                              {messageOptions.map((option) => {
                                const isSelected = selectedValues.includes(option.value);
                                return (
                                  <CommandItem
                                    key={option.value}
                                    value={option.labelKey}
                                    onSelect={() => {
                                      if (isSelected) {
                                        field.onChange(selectedValues.filter((v) => v !== option.value));
                                      } else {
                                        // Si "Tout le monde" ou "Personne" est sélectionné, ne garder que cette option
                                        if (option.value === 'EVERYONE' || option.value === 'NONE') {
                                          field.onChange([option.value]);
                                        }
                                        // Si on sélectionne autre chose, retirer "Tout le monde" et "Personne"
                                        else {
                                          const newValues = selectedValues.filter((v) => v !== 'EVERYONE' && v !== 'NONE');
                                          field.onChange([...newValues, option.value]);
                                        }
                                      }
                                    }}
                                    className='cursor-pointer'
                                  >
                                    <div className='flex items-center gap-2 flex-1'>
                                      <div
                                        className={cn(
                                          'flex h-4 w-4 items-center justify-center rounded-sm border border-primary',
                                          isSelected
                                            ? 'bg-primary text-primary-foreground'
                                            : 'opacity-50 [&_svg]:invisible'
                                        )}
                                      >
                                        <Check className='h-3 w-3' />
                                      </div>
                                      <div className='flex-1 text-sm'>
                                        {t(`communication.allowMessagesFrom.options.${option.labelKey}`)}
                                      </div>
                                    </div>
                                  </CommandItem>
                                );
                              })}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                  );
                }}
              />
            </div>

            <Separator />

            <div className='space-y-4'>
              <h4 className='font-medium'>{t('discoverability.title')}</h4>

              <Controller
                name='showOnlineStatus'
                control={control}
                render={({ field }) => (
                  <div className='flex items-center justify-between'>
                    <div className='space-y-1'>
                      <Label className='text-sm'>{t('discoverability.showOnlineStatus.label')}</Label>
                      <p className='text-xs text-muted-foreground'>{t('discoverability.showOnlineStatus.description')}</p>
                    </div>
                    <Switch checked={field.value ?? true} onCheckedChange={field.onChange} />
                  </div>
                )}
              />
            </div>
          </CardContent>
        </Card>
    </div>
  );
}
