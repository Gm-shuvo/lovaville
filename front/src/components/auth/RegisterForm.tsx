'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Eye, EyeOff, Loader2, UserPlus, X } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { useLogin, useRegister } from '@/hooks/api/useAuthApi';
import {
  getPasswordStrength,
  registerSchema,
  type RegisterFormData,
} from '@/lib/validations/auth';
import { useAuthStore } from '@/store/authStore';
import { UserRole } from '@app/common/enums/user-role.enum';
import { Input } from '../ui/input';

interface RegisterFormProps {
  className?: string;
  onSuccess?: () => void;
}

function PasswordStrengthIndicator({ password }: { password: string }) {
  const t = useTranslations('auth.register');
  const strength = getPasswordStrength(password);

  if (!password) return null;

  const getStrengthColor = (score: number) => {
    if (score <= 1) return 'bg-destructive';
    if (score <= 2) return 'bg-warning';
    if (score <= 3) return 'bg-warning';
    return 'bg-success';
  };

  const getStrengthText = (score: number) => {
    if (score <= 1) return t('strength.weak');
    if (score <= 2) return t('strength.fair');
    if (score <= 3) return t('strength.good');
    return t('strength.strong');
  };

  const getStrengthTextColor = (score: number) => {
    if (score <= 1) return 'text-destructive';
    if (score <= 2) return 'text-warning';
    if (score <= 3) return 'text-warning';
    return 'text-success';
  };

  return (
    <div className='mt-2'>
      <div className='flex items-center space-x-2 mb-1'>
        <div className='text-sm text-muted-foreground'>{t('passwordStrength')}</div>
        <div
          className={`text-sm font-medium ${getStrengthTextColor(strength.score)}`}
        >
          {getStrengthText(strength.score)}
        </div>
      </div>

      <div className='flex space-x-1 mb-2'>
        {[1, 2, 3, 4, 5].map(level => (
          <div
            key={level}
            className={`h-2 w-full rounded ${
              level <= strength.score
                ? getStrengthColor(strength.score)
                : 'bg-muted'
            }`}
          />
        ))}
      </div>

      {strength.feedback.length > 0 && (
        <ul className='text-xs text-muted-foreground space-y-1'>
          {strength.feedback.map((feedback, index) => (
            <li key={index} className='flex items-center space-x-1'>
              <X className='h-3 w-3 text-destructive' />
              <span>{feedback}</span>
            </li>
          ))}
        </ul>
      )}

      {strength.isStrong && (
        <div className='flex items-center space-x-1 text-xs text-success'>
          <Check className='h-3 w-3' />
          <span>{t('passwordMeetsRequirements')}</span>
        </div>
      )}
    </div>
  );
}

export function RegisterForm({ className, onSuccess }: RegisterFormProps) {
  const t = useTranslations('auth.register');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const registerMutation = useRegister();
  const loginMutation = useLogin();
  const error = useAuthStore(state => state.error);

  const form = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      fullName: '',
      nickname: '',
      dateOfBirth: '',
      // gender: '',
      // pronouns: '',
      phoneNumber: '',
      password: '',
      confirmPassword: '',
      roles: [UserRole.USER],
    },
  });

  const watchPassword = form.watch('password');

  const onSubmit = async (data: RegisterFormData) => {
    try {
      await registerMutation.mutateAsync({
        email: data.email,
        fullName: data.fullName,
        nickname: data.nickname,
        dateOfBirth: new Date(data.dateOfBirth),
        phoneNumber: data.phoneNumber || undefined,
        password: data.password,
        confirmPassword: data.confirmPassword,
        roles: data.roles || [],
        isActive: false, // 🆕 User starts as inactive until admin approval
      });

      // 🆕 Don't auto-login - redirect to waiting page instead
      // Registration successful, redirect to waiting page
      // toast.success('Registration successful! Please complete your profile setup.');

      // Call the onSuccess callback if provided
      if (onSuccess) {
        onSuccess();
        loginMutation.mutate({
          email: data.email,
          password: data.password,
        });
      }
    } catch (error) {
      // Error is handled by the mutation's onError callback
      console.error('Registration failed:', error);
    }
  };

  const isLoading = registerMutation.isPending;

  return (
    <div className={className}>
      {error && (
        <Alert variant='destructive' className='mb-4'>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className='space-y-4 sm:space-y-6'
        >
          {/* Personal Information */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold text-gray-900 dark:text-gray-100'>
              {t('personalInfo')}
            </h3>

            <div className='space-y-4 sm:grid sm:grid-cols-1 md:grid-cols-2 sm:gap-4 sm:space-y-0'>
              <FormField
                control={form.control}
                name='fullName'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className='text-sm font-medium text-gray-700 dark:text-gray-300'>
                      {t('fullName')} *
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('fullNamePlaceholder')}
                        autoComplete='name'
                        disabled={isLoading}
                        className='h-11 text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400 focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-800/50 transition-all rounded-lg'
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className='text-xs text-gray-600 dark:text-gray-400'>
                      {t('fullNameDescription')}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='nickname'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className='text-sm font-medium text-gray-700 dark:text-gray-300'>
                      {t('nickname')} *
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder={t('nicknamePlaceholder')}
                        autoComplete='username'
                        disabled={isLoading}
                        className='h-11 text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400 focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-800/50 transition-all rounded-lg'
                        {...field}
                      />
                    </FormControl>
                    <FormDescription className='text-xs text-gray-600 dark:text-gray-400'>
                      {t('nicknameDescription')}
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className='text-sm font-medium text-gray-700 dark:text-gray-300'>{t('email')} *</FormLabel>
                  <FormControl>
                    <Input
                      type='email'
                      placeholder={t('emailPlaceholder')}
                      autoComplete='email'
                      disabled={isLoading}
                      className='h-11 text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400 focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-800/50 transition-all rounded-lg'
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='space-y-4 sm:grid sm:grid-cols-1 md:grid-cols-2 sm:gap-4 sm:space-y-0'>
              <FormField
                control={form.control}
                name='dateOfBirth'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className='text-sm font-medium text-gray-700 dark:text-gray-300'>
                      {t('dateOfBirthLabel')}
                    </FormLabel>
                    <FormControl>
                      <Input
                        type='date'
                        disabled={isLoading}
                        className='h-11 text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400 focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-800/50 transition-all rounded-lg'
                        max={
                          new Date(
                            new Date().setFullYear(
                              new Date().getFullYear() - 18,
                            ),
                          )
                            .toISOString()
                            .split('T')[0]
                        }
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='phoneNumber'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className='text-sm font-medium text-gray-700 dark:text-gray-300'>
                      {t('phoneNumber')}{' '}
                      <span className='text-gray-400 dark:text-gray-500 font-normal'>
                        {t('phoneNumberOptional')}
                      </span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type='tel'
                        placeholder={t('phoneNumberPlaceholder')}
                        autoComplete='tel'
                        disabled={isLoading}
                        className='h-11 text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400 focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-800/50 transition-all rounded-lg'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* <div className='space-y-4 sm:grid sm:grid-cols-1 md:grid-cols-2 sm:gap-4 sm:space-y-0'>
              <FormField
                control={form.control}
                name='gender'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className='text-sm font-medium'>
                      Gender *
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder='e.g., Male, Female, Non-binary, etc.'
                        disabled={isLoading}
                        className='h-12 text-base sm:h-9 sm:text-sm'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='pronouns'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className='text-sm font-medium'>
                      Pronouns
                    </FormLabel>
                    <FormControl>
                      <Input
                        placeholder='e.g., he/him, she/her, they/them'
                        disabled={isLoading}
                        className='h-12 text-base sm:h-9 sm:text-sm'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div> */}
          </div>

          {/* Security Information */}
          <div className='space-y-4'>
            <h3 className='text-lg font-semibold text-gray-900 dark:text-gray-100'>
              {t('securityInfo')}
            </h3>

            <FormField
              control={form.control}
              name='password'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className='text-sm font-medium text-gray-700 dark:text-gray-300'>
                    {t('password')} *
                  </FormLabel>
                  <FormControl>
                    <div className='relative'>
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        placeholder={t('passwordPlaceholder')}
                        autoComplete='new-password'
                        disabled={isLoading}
                        className='h-11 text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400 focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-800/50 transition-all rounded-lg pr-12'
                        {...field}
                      />
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        onClick={() => setShowPassword(!showPassword)}
                        className='absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg'
                        disabled={isLoading}
                        tabIndex={-1}
                      >
                        {showPassword ? (
                          <EyeOff className='h-4 w-4' />
                        ) : (
                          <Eye className='h-4 w-4' />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <PasswordStrengthIndicator password={watchPassword} />
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='confirmPassword'
              render={({ field }) => (
                <FormItem>
                  <FormLabel className='text-sm font-medium text-gray-700 dark:text-gray-300'>
                    {t('confirmPassword')} *
                  </FormLabel>
                  <FormControl>
                    <div className='relative'>
                      <Input
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder={t('confirmPasswordPlaceholder')}
                        autoComplete='new-password'
                        disabled={isLoading}
                        className='h-11 text-sm bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 focus:border-purple-500 dark:focus:border-purple-400 focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-800/50 transition-all rounded-lg pr-12'
                        {...field}
                      />
                      <Button
                        type='button'
                        variant='ghost'
                        size='icon'
                        onClick={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                        className='absolute right-1 top-1/2 -translate-y-1/2 h-9 w-9 text-gray-500 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg'
                        disabled={isLoading}
                        tabIndex={-1}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className='h-4 w-4' />
                        ) : (
                          <Eye className='h-4 w-4' />
                        )}
                      </Button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className='flex items-start gap-2 sm:gap-3'>
            <Checkbox
              id='terms'
              checked={acceptTerms}
              onCheckedChange={checked => setAcceptTerms(checked === true)}
              disabled={isLoading}
              required
              className='mt-0.5 sm:mt-1 flex-shrink-0 border-purple-300 data-[state=checked]:bg-purple-600 data-[state=checked]:border-purple-600'
            />
            <Label
              htmlFor='terms'
              className='text-xs sm:text-sm text-gray-600 dark:text-gray-400 cursor-pointer leading-relaxed flex-1'
            >
              <span className='inline-block'>
                {t('termsPrefix')}{' '}
                <Link
                  href='/legal/terms'
                  className='text-xs sm:text-sm font-normal text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:underline'
                  target='_blank'
                >
                  {t('termsService')}
                </Link>{' '}
                {t('termsAnd')}{' '}
                <Link
                  href='/legal/privacy'
                  className='text-xs sm:text-sm font-normal text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:underline'
                  target='_blank'
                >
                  {t('privacyPolicy')}
                </Link>
              </span>
            </Label>
          </div>

          <Button
            type='submit'
            className='w-full h-11 text-base font-semibold bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-700 hover:via-violet-700 hover:to-indigo-700 text-white shadow-md hover:shadow-lg hover:shadow-purple-500/30 transition-all duration-300 rounded-lg'
            disabled={isLoading || !acceptTerms}
          >
            {isLoading ? (
              <>
                <Loader2 className='mr-2 h-5 w-5 animate-spin' />
                {t('submitting')}
              </>
            ) : (
              <>
                <UserPlus className='mr-2 h-5 w-5' />
                {t('submit')}
              </>
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}

export default RegisterForm;
