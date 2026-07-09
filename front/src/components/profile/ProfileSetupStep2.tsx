'use client';

import { useTranslations } from 'next-intl';
import { FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { CityAutocomplete } from '@/components/ui/city-autocomplete';
import { FileUpload } from '@/components/upload/FileUpload';
import { BannerSelector } from '@/components/profile/BannerSelector';
import { InitialProfileFormData } from '@/lib/validations/profile';
import { type FileInfoDto } from '@app/common/client';
import { MapPin } from 'lucide-react';
import { Control, UseFormSetValue } from 'react-hook-form';

interface ProfileSetupStep2Props {
  control: Control<InitialProfileFormData>;
  setValue: UseFormSetValue<InitialProfileFormData>;
  isLoading: boolean;
}

export function ProfileSetupStep2({ control, setValue, isLoading }: ProfileSetupStep2Props) {
  const t = useTranslations('profileSetup.step2');

  const handleProfilePictureUpload = (fileInfo: FileInfoDto) => {
    console.log('fileInfo', fileInfo);
    setValue('profilePictureUrl', fileInfo.url, { shouldValidate: true });
  };

  const handleUploadError = (error: Error) => {
    console.error('Upload error:', error);
    // The FileUpload component already shows toast errors
  };

  return (
    <>
      <div className="flex items-center space-x-2 mb-3 sm:mb-4">
        <div className="p-1.5 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-md shadow-sm shadow-purple-500/20">
          <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
        </div>
        <span className="text-base sm:text-lg font-semibold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">{t('title')}</span>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4 sm:mb-6">
        {t('description')}
      </p>

      <div className="space-y-4 sm:space-y-6">
        <FormField
          control={control}
          name="location"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">{t('location.label')}</FormLabel>
              <FormControl>
                <CityAutocomplete
                  value={field.value || ''}
                  onValueChange={field.onChange}
                  placeholder={t('location.placeholder')}
                  disabled={isLoading}
                  emptyText={t('location.noResults')}
                  searchingText={t('location.searching')}
                />
              </FormControl>
              <FormDescription className="text-xs sm:text-sm text-purple-600 dark:text-purple-400">
                {t('location.description')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Profile Photo Upload */}
        <FormField
          control={control}
          name="profilePictureUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">{t('profilePhoto.label')}</FormLabel>
              <FormControl>
                <div className="space-y-3">
                  <FileUpload
                    purpose="profile_picture"
                    variant="avatar"
                    currentFileUrl={field.value || undefined}
                    onUploadSuccess={handleProfilePictureUpload}
                    onUploadError={handleUploadError}
                    disabled={isLoading}
                    className="mx-auto"
                  />
                  <Input
                    placeholder={t('profilePhoto.urlPlaceholder')}
                    className="h-10 sm:h-12 text-sm sm:text-base border-purple-200 dark:border-purple-800 focus-visible:ring-purple-500 focus-visible:border-purple-500"
                    disabled={isLoading}
                    value={field.value || ''}
                    onChange={field.onChange}
                  />
                </div>
              </FormControl>
              <FormDescription className="text-xs sm:text-sm text-purple-600 dark:text-purple-400">
                {t('profilePhoto.description')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Cover Banner Selector */}
        <FormField
          control={control}
          name="coverPictureUrl"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm sm:text-base font-medium text-purple-900 dark:text-purple-100">{t('coverBanner.label')}</FormLabel>
              <FormControl>
                <BannerSelector
                  selectedBanner={field.value || undefined}
                  onSelectBanner={field.onChange}
                />
              </FormControl>
              <FormDescription className="text-xs sm:text-sm text-purple-600 dark:text-purple-400">
                {t('coverBanner.description')}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </>
  );
}
