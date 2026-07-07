'use client';

import { PendingRelationshipTags } from '@/components/relationship-tag';
import { AppearanceSettingsSection } from '@/components/settings/AppearanceSettingsSection';
import { IdentitySettingsSection } from '@/components/settings/IdentitySettingsSection';
import { PrivacySettingsSection } from '@/components/settings/PrivacySettingsSection';
import { ProfileSettingsSection } from '@/components/settings/ProfileSettingsSection';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SubscriptionSettings } from '@/components/settings/SubscriptionSettings';
import { useCurrentUser } from '@/hooks/api/useAuthApi';
import { useMyProfile, useUpdateProfile } from '@/hooks/api/useProfileApi';
import { useSocket } from '@/hooks/useSocket';
import { LogCategory, logger } from '@/lib/logger';
import { UpdateProfileFormData, updateProfileSchema } from '@/lib/validations/profile';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowLeft,
  CreditCard,
  Heart,
  Palette,
  Save,
  Shield,
  User
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';

export default function SettingsPage() {
  const t = useTranslations('settings');
  const { data: user, isLoading: userLoading } = useCurrentUser();
  const { data: profile, isLoading: profileLoading } = useMyProfile();
  const updateProfileMutation = useUpdateProfile();
  const { updateOnlineStatusVisibility } = useSocket();
  const [activeTab, setActiveTab] = useState('profile');

  // Form setup with react-hook-form
  const form = useForm<UpdateProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      bio: '',
      location: '',
      profilePictureUrl: '',
      coverPictureUrl: '',
      genderIdentity: 'MAN',
      sexualOrientation: 'STRAIGHT',
      relationshipStatus: 'SINGLE',
      lookingFor: [],
      libidoLevel: 'MODERATE_GOAT',
      allowMessagesFrom: ['EVERYONE'],
      showLocation: true,
      showAge: true,
      searchable: true,
      showOnlineStatus: true,
      showGenderIdentity: true,
      showSexualOrientation: true,
      showRelationshipStatus: true,
      showLookingFor: true,
      showLibidoLevel: false,
    },
  });

  const { control, handleSubmit, reset, formState: { isDirty, isSubmitting } } = form;

  // Reset form with profile data when it loads
  useEffect(() => {
    if (profile) {
      reset({
        bio: profile.bio || '',
        location: profile.location || '',
        profilePictureUrl: profile.profilePictureUrl || '',
        coverPictureUrl: profile.coverPictureUrl || '',
        showLocation: profile.showLocation ?? true,
        showAge: profile.showAge ?? true,
        searchable: profile.searchable ?? true,
        showOnlineStatus: profile.showOnlineStatus ?? true,
        allowMessagesFrom: profile.allowMessagesFrom || ['EVERYONE'],
        genderIdentity: profile.genderIdentity || 'MAN',
        sexualOrientation: profile.sexualOrientation || 'STRAIGHT',
        relationshipStatus: profile.relationshipStatus || 'SINGLE',
        lookingFor: profile.lookingFor || [],
        libidoLevel: profile.libidoLevel || 'MODERATE_GOAT',
        showGenderIdentity: profile.showGenderIdentity ?? true,
        showSexualOrientation: profile.showSexualOrientation ?? true,
        showRelationshipStatus: profile.showRelationshipStatus ?? true,
        showLookingFor: profile.showLookingFor ?? true,
        showLibidoLevel: profile.showLibidoLevel ?? false,
      });
    }
  }, [profile, reset]);

  if (userLoading || profileLoading || !user) {
    return (
      <div className='min-h-screen bg-gradient flex items-center justify-center'>
        <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-primary'></div>
      </div>
    );
  }

  const onSubmit = async (data: UpdateProfileFormData) => {
    try {
      // Clean the data to handle empty URL fields
      const cleanedData = {
        ...data,
        // Remove empty URL fields to avoid validation errors
        profilePictureUrl: data.profilePictureUrl?.trim() || undefined,
        coverPictureUrl: data.coverPictureUrl?.trim() || undefined,
        // Force all profiles to be searchable
        searchable: true,
      };

      // Remove bio from update if it hasn't changed to avoid unnecessary approval flow
      if (profile && cleanedData.bio === profile.bio) {
        delete cleanedData.bio;
      }

      // Remove undefined values to avoid sending them
      Object.keys(cleanedData).forEach(key => {
        if (cleanedData[key as keyof UpdateProfileFormData] === undefined || cleanedData[key as keyof UpdateProfileFormData] === '') {
          delete cleanedData[key as keyof UpdateProfileFormData];
        }
      });

      // Track if showOnlineStatus changed for socket sync
      const showOnlineStatusChanged = profile && profile.showOnlineStatus !== data.showOnlineStatus;

      logger.debug(LogCategory.USER, 'Sending profile update', cleanedData);
      await updateProfileMutation.mutateAsync(cleanedData);

      // Sync online status visibility with socket in real-time
      if (showOnlineStatusChanged && data.showOnlineStatus !== undefined) {
        updateOnlineStatusVisibility(data.showOnlineStatus);
        logger.debug(LogCategory.USER, 'Synced online status visibility with socket', { showOnlineStatus: data.showOnlineStatus });
      }

      reset(data);
    } catch (error) {
      logger.error(LogCategory.USER, 'Failed to update profile', error);
    }
  };

  const tabs = [
    { id: 'profile', label: t('tabs.profile'), icon: User },
    { id: 'identity', label: t('tabs.identity'), icon: Heart },
    { id: 'privacy', label: t('tabs.privacy'), icon: Shield },
    { id: 'subscription', label: t('tabs.subscription'), icon: CreditCard },
    { id: 'appearance', label: t('tabs.appearance'), icon: Palette },
  ];


  const renderTabContent = () => {
    switch (activeTab) {
      case 'profile':
        return <ProfileSettingsSection control={control} />;
      case 'identity':
        return <IdentitySettingsSection control={control} />;
      case 'privacy':
        return <PrivacySettingsSection control={control} />;
      case 'subscription':
        return <SubscriptionSettings />;
      case 'appearance':
        return <AppearanceSettingsSection />;
      default:
        return <ProfileSettingsSection control={control} />;
    }
  };

  return (
    <div className='min-h-screen bg-gradient'>
      <div className='container mx-auto py-4 sm:py-6 px-4 max-w-6xl'>
        {/* Header */}
        <div className='mb-4 sm:mb-6'>
          <div className='flex items-center space-x-3 sm:space-x-4 mb-3 sm:mb-4'>
            <Link href={`/profile/${user.slug}`} className='flex items-center text-muted-foreground hover:text-foreground text-sm sm:text-base'>
              <ArrowLeft className='w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2' />
              {t('backToProfile')}
            </Link>
          </div>

          <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4'>
            <div>
              <h1 className='text-xl sm:text-2xl lg:text-3xl font-bold text-foreground'>{t('title')}</h1>
              <p className='text-sm sm:text-base text-muted-foreground'>{t('subtitle')}</p>
            </div>

            {isDirty && (
              <Button
                onClick={handleSubmit(onSubmit)}
                disabled={isSubmitting}
                className='w-full sm:w-auto'
              >
                <Save className='w-4 h-4 mr-2' />
                {isSubmitting ? t('saving') : t('saveChanges')}
              </Button>
            )}
          </div>
        </div>

        <div className='grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6'>
          {/* Sidebar Navigation */}
          <div className='lg:col-span-1'>
            <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
              <CardContent className='p-3 sm:p-4'>
                <nav className='space-y-1'>
                  {tabs.map((tab) => {
                    const IconComponent = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-left transition-colors ${
                          activeTab === tab.id
                            ? 'bg-primary/10 text-primary border border-primary/20'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                        }`}
                      >
                        <IconComponent className='w-4 h-4 flex-shrink-0' />
                        <span className='text-sm font-medium'>{tab.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </CardContent>
            </Card>
          </div>

          {/* Main Content */}
          <div className='lg:col-span-3 space-y-4'>
            {/* Pending Relationship Tags Banner */}
            <PendingRelationshipTags />

            {renderTabContent()}
          </div>
        </div>
      </div>
    </div>
  );
}
