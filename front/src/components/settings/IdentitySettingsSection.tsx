'use client';

import { RelationshipTagManager } from '@/components/relationship-tag';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UpdateProfileFormData } from '@/lib/validations/profile';
import { Heart } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Control, Controller, useWatch } from 'react-hook-form';

type IdentitySettingsSectionProps = {
  control: Control<UpdateProfileFormData>;
};

export function IdentitySettingsSection({ control }: IdentitySettingsSectionProps) {
  const t = useTranslations('settings.identity');
  const relationshipStatus = useWatch({ control, name: 'relationshipStatus' });

  return (
    <div className='space-y-4 sm:space-y-6'>
      <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
        <CardHeader className='pb-4'>
          <CardTitle className='flex items-center space-x-2'>
            <Heart className='w-5 h-5' />
            <span>{t('title')}</span>
            </CardTitle>
            <CardDescription>
            {t('description')}
            </CardDescription>
          </CardHeader>
        <CardContent className='space-y-6'>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <Controller
              name='genderIdentity'
              control={control}
              render={({ field }) => (
                <div className='space-y-2'>
                  <Label htmlFor='genderIdentity'>{t('genderIdentity.label')}</Label>
                  <Select value={field.value || ''} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('genderIdentity.placeholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='MAN'>{t('genderIdentity.options.man')}</SelectItem>
                      <SelectItem value='WOMAN'>{t('genderIdentity.options.woman')}</SelectItem>
                      <SelectItem value='TRANS_MAN'>{t('genderIdentity.options.transMan')}</SelectItem>
                      <SelectItem value='TRANS_WOMAN'>{t('genderIdentity.options.transWoman')}</SelectItem>
                      <SelectItem value='NON_BINARY'>{t('genderIdentity.options.nonBinary')}</SelectItem>
                      <SelectItem value='GENDERFLUID'>{t('genderIdentity.options.genderfluid')}</SelectItem>
                      <SelectItem value='AGENDER'>{t('genderIdentity.options.agender')}</SelectItem>
                      <SelectItem value='GENDERQUEER'>{t('genderIdentity.options.genderqueer')}</SelectItem>
                      <SelectItem value='TRAV_MALE_CROSS_DRESSER'>{t('genderIdentity.options.travMale')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            />

            <Controller
              name='sexualOrientation'
              control={control}
              render={({ field }) => (
                <div className='space-y-2'>
                  <Label htmlFor='sexualOrientation'>{t('sexualOrientation.label')}</Label>
                  <Select value={field.value || ''} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('sexualOrientation.placeholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='STRAIGHT'>{t('sexualOrientation.options.straight')}</SelectItem>
                      <SelectItem value='GAY'>{t('sexualOrientation.options.gay')}</SelectItem>
                      <SelectItem value='LESBIAN'>{t('sexualOrientation.options.lesbian')}</SelectItem>
                      <SelectItem value='BISEXUAL'>{t('sexualOrientation.options.bisexual')}</SelectItem>
                      <SelectItem value='PANSEXUAL'>{t('sexualOrientation.options.pansexual')}</SelectItem>
                      <SelectItem value='QUEER'>{t('sexualOrientation.options.queer')}</SelectItem>
                      <SelectItem value='DEMISEXUAL'>{t('sexualOrientation.options.demisexual')}</SelectItem>
                      <SelectItem value='ASEXUAL'>{t('sexualOrientation.options.asexual')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            />
          </div>

          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <Controller
              name='relationshipStatus'
              control={control}
              render={({ field }) => (
                <div className='space-y-2'>
                  <Label htmlFor='relationshipStatus'>{t('relationshipStatus.label')}</Label>
                  <Select value={field.value || ''} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('relationshipStatus.placeholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='SINGLE'>{t('relationshipStatus.options.single')}</SelectItem>
                      <SelectItem value='COUPLE_MARRIED'>{t('relationshipStatus.options.coupleMarried')}</SelectItem>
                      <SelectItem value='OPEN_RELATIONSHIP'>{t('relationshipStatus.options.openRelationship')}</SelectItem>
                      <SelectItem value='POLYAMOROUS'>{t('relationshipStatus.options.polyamorous')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            />

            <Controller
              name='libidoLevel'
              control={control}
              render={({ field }) => (
                <div className='space-y-2'>
                  <Label htmlFor='libidoLevel'>{t('libidoLevel.label')}</Label>
                  <Select value={field.value || ''} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder={t('libidoLevel.placeholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='ASEXUAL_HUMAN'>{t('libidoLevel.options.asexual')}</SelectItem>
                      <SelectItem value='VERY_LOW_PANDA'>{t('libidoLevel.options.veryLowPanda')}</SelectItem>
                      <SelectItem value='LOW_SLOTH'>{t('libidoLevel.options.lowSloth')}</SelectItem>
                      <SelectItem value='MILD_BARN_OWL'>{t('libidoLevel.options.mildBarnOwl')}</SelectItem>
                      <SelectItem value='MODERATE_GOAT'>{t('libidoLevel.options.moderateGoat')}</SelectItem>
                      <SelectItem value='HIGH_WHITE_TAILED_DEER'>{t('libidoLevel.options.highDeer')}</SelectItem>
                      <SelectItem value='VERY_HIGH_BOTTLENOSE_DOLPHIN'>{t('libidoLevel.options.veryHighDolphin')}</SelectItem>
                      <SelectItem value='DEATH_DRIVE_ANTECHINUS'>{t('libidoLevel.options.deathDrive')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            />
          </div>

          {/* Relationship Tag Manager - Only shown when in a relationship */}
          <RelationshipTagManager currentStatus={relationshipStatus} />

          <Controller
            name='lookingFor'
            control={control}
            render={({ field }) => (
              <div className='space-y-2'>
                <Label>{t('lookingFor.label')}</Label>
                <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2'>
                  {([
                    { value: 'DONT_KNOW_EXPLORING', label: t('lookingFor.options.dontKnow') },
                    { value: 'LOVER_LONG_TERM_RELATIONSHIP', label: t('lookingFor.options.loverLongTerm') },
                    { value: 'EXPLORING_OPTIONS', label: t('lookingFor.options.exploring') },
                    { value: 'ONE_NIGHT_STAND', label: t('lookingFor.options.oneNight') },
                    { value: 'SWINGERS', label: t('lookingFor.options.swingers') },
                    { value: 'CASUAL_DATING', label: t('lookingFor.options.casualDating') },
                    { value: 'FRIENDS', label: t('lookingFor.options.friends') },
                    { value: 'FRIENDS_WITH_BENEFITS', label: t('lookingFor.options.friendsBenefits') },
                    { value: 'TRAVEL_COMPANIONS', label: t('lookingFor.options.travel') },
                    { value: 'PREFER_NOT_TO_SAY', label: t('lookingFor.options.preferNotSay') },
                  ] as const).map((option) => (
                    <div key={option.value} className='flex items-center space-x-2'>
                      <input
                        type='checkbox'
                        id={option.value}
                        className='rounded border-border'
                        checked={field.value?.includes(option.value) || false}
                        onChange={(e) => {
                          const currentValues = field.value || [];
                          if (e.target.checked) {
                            field.onChange([...currentValues, option.value]);
                          } else {
                            field.onChange(currentValues.filter(v => v !== option.value));
                          }
                        }}
                      />
                      <Label htmlFor={option.value} className='text-xs cursor-pointer'>
                        {option.label}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            )}
          />
          </CardContent>
        </Card>
    </div>
  );
}
