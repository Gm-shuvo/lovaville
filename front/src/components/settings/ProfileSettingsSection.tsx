'use client';

import { BannerSelector } from '@/components/profile/BannerSelector';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { CityAutocomplete } from '@/components/ui/city-autocomplete';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { FileUpload } from '@/components/upload/FileUpload';
import { useMyProfile } from '@/hooks/api/useProfileApi';
import { LogCategory, logger } from '@/lib/logger';
import { UpdateProfileFormData } from '@/lib/validations/profile';
import type { FileInfoDto } from '@app/common/client';
import { Camera, Clock, User } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Control, Controller } from 'react-hook-form';

type ProfileSettingsSectionProps = {
  control: Control<UpdateProfileFormData>;
};

export function ProfileSettingsSection({ control }: ProfileSettingsSectionProps) {
  const t = useTranslations('settings.profile');
  const { data: profile } = useMyProfile();

  return (
    <div className='space-y-4 sm:space-y-6'>
      <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
        <CardHeader className='pb-4'>
          <CardTitle className='flex items-center space-x-2'>
            <User className='w-5 h-5' />
            <span>{t('title')}</span>
          </CardTitle>
          <CardDescription>
            {t('description')}
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          {/* Bio field - part of Profile data */}
          <Controller
            name='bio'
            control={control}
            render={({ field }) => (
              <div className='space-y-2'>
                <div className='flex items-center justify-between'>
                  <Label htmlFor='bio'>{t('bio.label')}</Label>
                  {profile?.bioApprovalStatus === 'PENDING' && profile.pendingBio && (
                    <span className='text-xs font-normal bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 px-3 py-1 rounded-full flex items-center gap-1'>
                      <Clock className='h-3 w-3' />
                      {t('bio.pendingApproval')}
                    </span>
                  )}
                </div>
                <Textarea
                  id='bio'
                  placeholder={t('bio.placeholder')}
                  rows={4}
                  maxLength={500}
                  {...field}
                />
                <p className='text-xs text-muted-foreground'>
                  {t('bio.charactersCount', { count: field.value?.length || 0 })}
                </p>
              </div>
            )}
          />

          <Controller
            name='location'
            control={control}
            render={({ field }) => (
              <div className='space-y-2'>
                <Label htmlFor='location'>{t('location.label')}</Label>
                <CityAutocomplete
                  value={field.value || ''}
                  onValueChange={field.onChange}
                  placeholder={t('location.placeholder')}
                />
              </div>
            )}
          />

          <Separator />

          <div className='space-y-4'>
            <h4 className='font-medium flex items-center space-x-2'>
              <Camera className='w-4 h-4' />
              <span>{t('profilePicture.title')}</span>
            </h4>

            <Controller
              name='profilePictureUrl'
              control={control}
              render={({ field }) => (
                <div className='space-y-2'>
                  <Label>{t('profilePicture.label')}</Label>
                  <FileUpload
                    purpose='profile_picture'
                    variant='avatar'
                    currentFileUrl={field.value || undefined}
                    onUploadSuccess={(fileInfo: FileInfoDto) => {
                      field.onChange(fileInfo.url);
                    }}
                    onUploadError={(error) => {
                      logger.error(LogCategory.USER, 'Profile picture upload failed', error);
                    }}
                    className='mx-auto'
                  />
                  <p className='text-xs text-muted-foreground text-center'>
                    {t('profilePicture.clickToUpload')}
                  </p>
                </div>
              )}
            />
          </div>

          <Separator />

          <div className='space-y-4'>
            <h4 className='font-medium flex items-center space-x-2'>
              <Camera className='w-4 h-4' />
              <span>{t('coverBanner.title')}</span>
            </h4>

            <Controller
              name='coverPictureUrl'
              control={control}
              render={({ field }) => (
                <BannerSelector
                  selectedBanner={field.value || undefined}
                  onSelectBanner={field.onChange}
                />
              )}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
