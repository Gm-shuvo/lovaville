'use client';

import { BannerSelector } from '@/components/profile/BannerSelector';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CityAutocomplete } from '@/components/ui/city-autocomplete';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FileUpload } from '@/components/upload/FileUpload';
import { useCreateProfile, useUpdateProfile } from '@/hooks/api/useProfileApi';
import { InitialProfileFormData, UpdateProfileFormData, initialProfileSchema, updateProfileSchema } from '@/lib/validations/profile';
import { FileInfoDto, ProfileResponseDto } from '@app/common/client';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Camera,
  Heart,
  MapPin,
  PenTool,
  Save,
  Settings,
  User
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';

interface InlineProfileCompletionProps {
  hasProfile: boolean;
  profileCompleteness?: number;
  profile?: ProfileResponseDto;
}

export function InlineProfileCompletion({
  hasProfile,
  profileCompleteness = 0,
  profile
}: InlineProfileCompletionProps) {
  const t = useTranslations('profile.completion');
  const [isExpanded, setIsExpanded] = useState(false);
  const createProfileMutation = useCreateProfile();
  const updateProfileMutation = useUpdateProfile();

  // Form setup
  const form = useForm<InitialProfileFormData | UpdateProfileFormData>({
    resolver: zodResolver(hasProfile ? updateProfileSchema : initialProfileSchema),
    defaultValues: hasProfile ? {
      bio: profile?.bio || '',
      location: profile?.location || '',
      profilePictureUrl: profile?.profilePictureUrl || '',
      coverPictureUrl: profile?.coverPictureUrl || '',
      showLocation: profile?.showLocation ?? true,
      showAge: profile?.showAge ?? true,
      searchable: profile?.searchable ?? true,
      showOnlineStatus: profile?.showOnlineStatus ?? true,
      allowMessagesFrom: profile?.allowMessagesFrom || ['EVERYONE'],
      genderIdentity: profile?.genderIdentity || 'MAN',
      sexualOrientation: profile?.sexualOrientation || 'STRAIGHT',
      relationshipStatus: profile?.relationshipStatus || 'SINGLE',
      lookingFor: profile?.lookingFor || [],
      libidoLevel: profile?.libidoLevel || 'MODERATE_GOAT',
      showGenderIdentity: profile?.showGenderIdentity ?? true,
      showSexualOrientation: profile?.showSexualOrientation ?? true,
      showRelationshipStatus: profile?.showRelationshipStatus ?? true,
      showLookingFor: profile?.showLookingFor ?? true,
      showLibidoLevel: profile?.showLibidoLevel ?? false,
    } : {
      bio: '',
      location: '',
      profilePictureUrl: '',
      coverPictureUrl: '',
      showLocation: true,
      showAge: true,
      searchable: true,
      showOnlineStatus: true,
      allowMessagesFrom: ['EVERYONE'],
      genderIdentity: 'MAN',
      sexualOrientation: 'STRAIGHT',
      relationshipStatus: 'SINGLE',
      lookingFor: [],
      libidoLevel: 'MODERATE_GOAT',
      showGenderIdentity: true,
      showSexualOrientation: true,
      showRelationshipStatus: true,
      showLookingFor: true,
      showLibidoLevel: false,
    },
  });

  const { control, handleSubmit, formState: { isSubmitting } } = form;

  const onSubmit = async (data: InitialProfileFormData | UpdateProfileFormData) => {
    try {
      // Clean the data to handle empty URL fields
      const cleanedData = {
        ...data,
        // Remove empty URL fields to avoid validation errors
        profilePictureUrl: data.profilePictureUrl?.trim() || undefined,
        coverPictureUrl: data.coverPictureUrl?.trim() || undefined,
      };

      // Remove undefined values to avoid sending them (only for updates)
      if (hasProfile) {
        Object.keys(cleanedData).forEach(key => {
          if (cleanedData[key as keyof UpdateProfileFormData] === undefined || cleanedData[key as keyof UpdateProfileFormData] === '') {
            delete cleanedData[key as keyof UpdateProfileFormData];
          }
        });

        console.log('Sending profile update:', cleanedData);
        await updateProfileMutation.mutateAsync(cleanedData as UpdateProfileFormData);
      } else {
        console.log('Creating profile:', cleanedData);
        await createProfileMutation.mutateAsync(cleanedData as InitialProfileFormData);
      }
      setIsExpanded(false);
    } catch (error) {
      console.error('Failed to save profile:', error);
    }
  };

  return (
    <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl mb-6'>
      <CardHeader className='pb-4'>
        <div className='flex items-center justify-between'>
          <div>
            <CardTitle className='text-lg font-bold flex items-center space-x-2'>
              <User className='h-5 w-5 text-primary' />
              <span>{hasProfile ? t('completeProfile') : t('createProfile')}</span>
            </CardTitle>
            <CardDescription>
              {hasProfile
                ? t('profileComplete', { percent: profileCompleteness })
                : t('getStarted')
              }
            </CardDescription>
          </div>
          <div className='flex items-center space-x-3'>
            <div className='text-right'>
              <div className='text-2xl font-bold text-primary'>
                {profileCompleteness}%
              </div>
              <div className='text-xs text-muted-foreground'>{t('complete', { percent: '' })}</div>
            </div>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? t('collapse') : t('edit')}
            </Button>
          </div>
        </div>

        {hasProfile && (
          <Progress value={profileCompleteness} className='mt-3' />
        )}
      </CardHeader>

      {isExpanded ? (
        <CardContent className='space-y-6'>
          <form onSubmit={handleSubmit(onSubmit)} className='space-y-6'>
            {/* Basic Information */}
            <div className='space-y-4'>
              <h4 className='font-medium text-sm text-muted-foreground uppercase tracking-wide'>{t('basicInformation')}</h4>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <Controller
                  name='bio'
                  control={control}
                  render={({ field, fieldState: { error } }) => (
                    <div className='space-y-2 sm:col-span-2'>
                      <Label htmlFor='bio'>{t('bio')}</Label>
                      <Textarea
                        id='bio'
                        placeholder={t('bioPlaceholder')}
                        rows={3}
                        maxLength={500}
                        {...field}
                      />
                      {error && <p className='text-xs text-destructive'>{error.message}</p>}
                      <p className='text-xs text-muted-foreground'>
                        {t('characters', { count: field.value?.length || 0 })}
                      </p>
                    </div>
                  )}
                />

                <Controller
                  name='location'
                  control={control}
                  render={({ field, fieldState: { error } }) => (
                    <div className='space-y-2'>
                      <Label htmlFor='location'>{t('location')}</Label>
                      <CityAutocomplete
                        value={field.value || ''}
                        onValueChange={field.onChange}
                        placeholder={t('locationPlaceholder')}
                        disabled={isSubmitting}
                        emptyText={t('noResults')}
                        searchingText={t('searching')}
                      />
                      {error && <p className='text-xs text-destructive'>{error.message}</p>}
                    </div>
                  )}
                />

                <Controller
                  name='profilePictureUrl'
                  control={control}
                  render={({ field, fieldState: { error } }) => (
                    <div className='space-y-2 sm:col-span-2'>
                      <Label>{t('profilePicture')}</Label>
                      <FileUpload
                        purpose='profile_picture'
                        variant='avatar'
                        currentFileUrl={field.value || undefined}
                        onUploadSuccess={(fileInfo: FileInfoDto) => {
                          field.onChange(fileInfo.url);
                        }}
                        onUploadError={(error) => {
                          console.error('Profile picture upload failed:', error);
                        }}
                        className='mx-auto'
                      />
                      {error && <p className='text-xs text-destructive'>{error.message}</p>}
                      <p className='text-xs text-muted-foreground text-center'>
                        {t('clickToUpload')}
                      </p>
                    </div>
                  )}
                />

                <Controller
                  name='coverPictureUrl'
                  control={control}
                  render={({ field, fieldState: { error } }) => (
                    <div className='space-y-2 sm:col-span-2'>
                      <Label>{t('coverBanner')}</Label>
                      <BannerSelector
                        selectedBanner={field.value || undefined}
                        onSelectBanner={field.onChange}
                      />
                      {error && <p className='text-xs text-destructive'>{error.message}</p>}
                    </div>
                  )}
                />
              </div>
            </div>

            {/* Identity Information */}
            <div className='space-y-4'>
              <h4 className='font-medium text-sm text-muted-foreground uppercase tracking-wide'>{t('identity')}</h4>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <Controller
                  name='genderIdentity'
                  control={control}
                  render={({ field }) => (
                    <div className='space-y-2'>
                      <Label>{t('genderIdentity')}</Label>
                      <Select value={field.value || ''} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder={t('genderIdentityPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='MAN'>Man</SelectItem>
                          <SelectItem value='WOMAN'>Woman</SelectItem>
                          <SelectItem value='TRANS_MAN'>Trans man</SelectItem>
                          <SelectItem value='TRANS_WOMAN'>Trans woman</SelectItem>
                          <SelectItem value='NON_BINARY'>Non-binary</SelectItem>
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
                      <Label>{t('sexualOrientation')}</Label>
                      <Select value={field.value || ''} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder={t('orientationPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='STRAIGHT'>Straight</SelectItem>
                          <SelectItem value='GAY'>Gay</SelectItem>
                          <SelectItem value='LESBIAN'>Lesbian</SelectItem>
                          <SelectItem value='BISEXUAL'>Bisexual</SelectItem>
                          <SelectItem value='PANSEXUAL'>Pansexual</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                />

                <Controller
                  name='relationshipStatus'
                  control={control}
                  render={({ field }) => (
                    <div className='space-y-2'>
                      <Label>{t('relationshipStatus')}</Label>
                      <Select value={field.value || ''} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder={t('statusPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='SINGLE'>💙 Single</SelectItem>
                          <SelectItem value='COUPLE_MARRIED'>💍 Couple / Married</SelectItem>
                          <SelectItem value='OPEN_RELATIONSHIP'>💕 Open Relationship</SelectItem>
                          <SelectItem value='POLYAMOROUS'>💖 Polyamorous</SelectItem>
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
                      <Label>{t('libidoLevel')}</Label>
                      <Select value={field.value || ''} onValueChange={field.onChange}>
                        <SelectTrigger>
                          <SelectValue placeholder={t('libidoPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value='ASEXUAL_HUMAN'>🚫 Asexual</SelectItem>
                          <SelectItem value='VERY_LOW_PANDA'>🐼 Very Low (Panda)</SelectItem>
                          <SelectItem value='LOW_SLOTH'>🦥 Low (Sloth)</SelectItem>
                          <SelectItem value='MODERATE_GOAT'>🐐 Moderate (Goat)</SelectItem>
                          <SelectItem value='HIGH_WHITE_TAILED_DEER'>🦌 High (Deer)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className='flex flex-col sm:flex-row gap-3 pt-4 border-t border-border/20'>
              <Button
                type='submit'
                disabled={isSubmitting}
                className='flex-1'
              >
                <Save className='h-4 w-4 mr-2' />
                {isSubmitting ? t('saving') : (hasProfile ? t('updateProfile') : t('createProfile'))}
              </Button>
              <Button
                type='button'
                variant='outline'
                onClick={() => setIsExpanded(false)}
                className='flex-1'
              >
                {t('cancel')}
              </Button>
            </div>
          </form>
        </CardContent>
      ) : (
        <CardContent className='space-y-4'>
          {/* Quick Status */}
          <div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
            {[
              {
                icon: PenTool,
                label: t('bio'),
                completed: !!profile?.bio,
                value: profile?.bio ? `${profile.bio.substring(0, 20)}...` : t('addBio')
              },
              {
                icon: MapPin,
                label: t('location'),
                completed: !!profile?.location,
                value: profile?.location || t('addLocation')
              },
              {
                icon: Heart,
                label: t('identity'),
                completed: !!(profile?.genderIdentity && profile?.sexualOrientation),
                value: profile?.genderIdentity ? t('set') : t('addIdentity')
              },
              {
                icon: Camera,
                label: t('profilePicture'),
                completed: !!profile?.profilePictureUrl,
                value: profile?.profilePictureUrl ? t('added') : t('addPhotos')
              },
            ].map((item, index) => (
              <div
                key={index}
                className={`flex flex-col items-center space-y-2 p-3 rounded-lg border transition-colors ${
                  item.completed
                    ? 'bg-primary/10 border-primary/20 text-primary'
                    : 'bg-muted/30 border-border/20 text-muted-foreground'
                }`}
              >
                <item.icon className='h-4 w-4' />
                <div className='text-center'>
                  <p className='text-xs font-medium'>{item.label}</p>
                  <p className='text-xs opacity-75 truncate max-w-[80px]'>{item.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className='flex flex-col sm:flex-row gap-3 pt-2'>
            <Button
              onClick={() => setIsExpanded(true)}
              className='flex-1'
              size='sm'
            >
              <PenTool className='h-4 w-4 mr-2' />
              {hasProfile ? t('editProfile') : t('createProfile')}
            </Button>
            <Link href='/settings' className='flex-1'>
              <Button variant='outline' className='w-full' size='sm'>
                <Settings className='h-4 w-4 mr-2' />
                {t('advancedSettings')}
              </Button>
            </Link>
          </div>

          {/* Encouragement Message */}
          <div className='text-center pt-2 pb-1'>
            <p className='text-sm text-muted-foreground'>
              {hasProfile
                ? t('completeToConnect')
                : t('createToConnect')
              }
            </p>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
