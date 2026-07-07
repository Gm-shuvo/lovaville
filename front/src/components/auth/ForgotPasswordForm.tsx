'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { z } from 'zod';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForgotPassword } from '@/hooks/api/useAuthApi';

const forgotPasswordSchema = z.object({
  email: z.string().email('Adresse e-mail invalide'),
});

type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordForm() {
  const t = useTranslations('auth.forgotPassword');
  const [showSuccess, setShowSuccess] = useState(false);
  const forgotPasswordMutation = useForgotPassword();

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: '',
    },
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    try {
      await forgotPasswordMutation.mutateAsync(data);
      setShowSuccess(true);
      form.reset();
    } catch (error) {
      console.error('Forgot password failed:', error);
    }
  };

  const isLoading = forgotPasswordMutation.isPending;

  if (showSuccess) {
    return (
      <Card className="border-purple-200/50 dark:border-purple-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-purple-500/10 rounded-2xl overflow-hidden">
        <CardContent className="pt-6 space-y-6">
          <Alert className="bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-green-200 dark:border-green-800 rounded-xl shadow-sm">
            <AlertDescription className="text-green-800 dark:text-green-200 font-medium">
              {t('successMessage')}
            </AlertDescription>
          </Alert>

          <div className="text-center">
            <Link
              href="/login"
              className="text-sm sm:text-base font-medium text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:underline transition-colors"
            >
              {t('backToLogin')}
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-purple-200/50 dark:border-purple-800/50 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl shadow-2xl shadow-purple-500/10 rounded-2xl overflow-hidden">
      <CardHeader className="space-y-2 sm:space-y-3 pb-4 sm:pb-6">
        <CardTitle className="text-xl sm:text-2xl font-bold text-center bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
          {t('title')}
        </CardTitle>
        <CardDescription className="text-center text-sm sm:text-base text-gray-600 dark:text-gray-300">
          {t('description')}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {forgotPasswordMutation.error && (
          <Alert variant="destructive" className="bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30 border-red-200 dark:border-red-800 rounded-xl shadow-sm">
            <AlertDescription className="text-red-800 dark:text-red-200 font-medium">
              {forgotPasswordMutation.error instanceof Error
                ? forgotPasswordMutation.error.message
                : t('error')}
            </AlertDescription>
          </Alert>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem className="group">
                  <FormLabel className="text-sm font-medium">
                    {t('email')}
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder={t('emailPlaceholder')}
                      autoComplete="email"
                      disabled={isLoading}
                      className="h-12 text-sm bg-background/50 border-border/60 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-200"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              className="w-full h-12 text-base bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-105 font-semibold"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  {t('sending')}
                </>
              ) : (
                t('submit')
              )}
            </Button>

            <div className="text-center">
              <Link
                href="/login"
                className="text-sm sm:text-base font-medium text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:underline transition-colors"
              >
                {t('backToLogin')}
              </Link>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
