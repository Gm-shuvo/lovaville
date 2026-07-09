'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LogOut, User, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { LanguageSwitcher } from '@/components/ui/language-switcher';

import { ProfileSetupNavigation } from '@/components/profile/ProfileSetupNavigation';
import { ProfileSetupProgress } from '@/components/profile/ProfileSetupProgress';
import { ProfileSetupStep1 } from '@/components/profile/ProfileSetupStep1';
import { ProfileSetupStep2 } from '@/components/profile/ProfileSetupStep2';
import { ProfileSetupStep3 } from '@/components/profile/ProfileSetupStep3';
import { ProfileSetupStep4 } from '@/components/profile/ProfileSetupStep4';
import { ProfileSetupStep5 } from '@/components/profile/ProfileSetupStep5';

import { useLogout } from '@/hooks/api/useAuthApi';
import { useCreateProfile } from '@/hooks/api/useProfileApi';
import { useAuth } from '@/hooks/useAuth';
import { LogCategory, logger } from '@/lib/logger';
import { initialProfileSchema, type InitialProfileFormData } from '@/lib/validations/profile';

export default function ProfileSetupPage() {
  const t = useTranslations('profileSetup');
  const router = useRouter();
  const { user } = useAuth();
  const createProfileMutation = useCreateProfile();
  const logoutMutation = useLogout();
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 5;

  const form = useForm<InitialProfileFormData>({
    resolver: zodResolver(initialProfileSchema),
    defaultValues: {
      profilePictureUrl: '',
      coverPictureUrl: '',
      bio: '',
      location: '',
      showLocation: true,
      showAge: true,
      searchable: true,
      showOnlineStatus: true,
      allowMessagesFrom: ['EVERYONE'],
      // New fields with defaults
      genderIdentity: 'MAN', // Default value, user will change
      sexualOrientation: 'STRAIGHT', // Default value, user will change
      relationshipStatus: 'SINGLE', // Default value, user will change
      lookingFor: [], // Empty array, user must select at least one
      libidoLevel: 'MODERATE_GOAT', // Default value, user will change
      // Privacy settings for new fields
      showGenderIdentity: true,
      showSexualOrientation: true,
      showRelationshipStatus: true,
      showLookingFor: true,
      showLibidoLevel: true,
    },
  });

  const handleSubmit = async (data: InitialProfileFormData) => {
    try {
      const cleanedData = {
        ...data,
        profilePictureUrl: data.profilePictureUrl || undefined,
        coverPictureUrl: data.coverPictureUrl || undefined,
      };

      await createProfileMutation.mutateAsync(cleanedData);
      // TODO: Restore pending-approval flow when manual validation is needed
      // router.replace('/pending-approval');
      router.replace('/'); // Direct access - approval is now automatic with Stripe verification
    } catch (error) {
      logger.error(LogCategory.USER, 'Profile creation failed', error);
    }
  };

  const handleNext = async () => {
    const fields = getStepFields(currentStep);
    const isValid = await form.trigger(fields);

    if (isValid && currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleFormSubmit = async () => {
    // Validate all fields before submission
    const isValid = await form.trigger();
    if (isValid) {
      const data = form.getValues();
      await handleSubmit(data);
    }
  };

  const getStepFields = (step: number): (keyof InitialProfileFormData)[] => {
    switch (step) {
      case 1:
        return ['bio'];
      case 2:
        return ['location', 'profilePictureUrl', 'coverPictureUrl'];
      case 3:
        return ['genderIdentity', 'sexualOrientation', 'relationshipStatus'];
      case 4:
        return ['lookingFor', 'libidoLevel'];
      case 5:
        return ['showLocation', 'showAge', 'searchable', 'showOnlineStatus', 'allowMessagesFrom', 'showGenderIdentity', 'showSexualOrientation', 'showRelationshipStatus', 'showLookingFor', 'showLibidoLevel'];
      default:
        return [];
    }
  };

  const isLoading = createProfileMutation.isPending;

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return <ProfileSetupStep1 control={form.control} isLoading={isLoading} />;
      case 2:
        return <ProfileSetupStep2 control={form.control} setValue={form.setValue} isLoading={isLoading} />;
      case 3:
        return <ProfileSetupStep3 control={form.control} isLoading={isLoading} />;
      case 4:
        return <ProfileSetupStep4 control={form.control} isLoading={isLoading} />;
      case 5:
        return <ProfileSetupStep5 control={form.control} isLoading={isLoading} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20">
      {/* Language Switcher - Top Left */}
      <div className="fixed top-4 left-4 z-50">
        <LanguageSwitcher />
      </div>

      {/* Decorative blur circles */}
      <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full px-4 sm:px-6 md:container md:mx-auto py-8 sm:py-12 md:py-16 md:max-w-2xl relative z-10">
        {/* Header */}
        <div className="text-center mb-6 sm:mb-8 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-center space-x-2 mb-3 sm:mb-4 relative">
            <div className="p-2 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-lg shadow-md shadow-purple-500/20">
              <User className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
              {t('header.title')}
            </h1>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              className="absolute right-0 top-1/2 -translate-y-1/2 text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-900/30"
              title={t('header.logoutTooltip')}
            >
              <LogOut className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
          <p className="text-base sm:text-lg text-gray-600 dark:text-gray-300 px-2 sm:px-0">
            {t('header.welcomeMessage', { nickname: user?.nickname || 'friend' })}
          </p>

          {/* Progress */}
          <ProfileSetupProgress currentStep={currentStep} totalSteps={totalSteps} />
        </div>

        {/* Error Display */}
        {createProfileMutation.error && (
          <Alert variant="destructive" className="mb-6 bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30 border-red-200 dark:border-red-800 rounded-xl shadow-sm">
            <X className="h-4 w-4" />
            <AlertDescription className="text-red-800 dark:text-red-200 font-medium">
              {createProfileMutation.error.message || t('errors.createFailed')}
            </AlertDescription>
          </Alert>
        )}

        {/* Form - Note: We don't use onSubmit here to prevent auto-submission */}
        <Form {...form}>
          <div className="space-y-4 sm:space-y-6">
            <div className="border-purple-200/50 dark:border-purple-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-purple-500/10 rounded-2xl overflow-hidden">
              <div className="p-4 sm:p-6 md:p-8">
                {renderCurrentStep()}
              </div>
            </div>

            {/* Navigation */}
            <ProfileSetupNavigation
              currentStep={currentStep}
              totalSteps={totalSteps}
              isLoading={isLoading}
              onPrevious={handlePrevious}
              onNext={handleNext}
              onSubmit={handleFormSubmit}
            />
          </div>
        </Form>
      </div>
    </div>
  );
}
