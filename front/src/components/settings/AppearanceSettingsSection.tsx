'use client';

import { DeleteAccountDialog } from '@/components/settings/DeleteAccountDialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Monitor, Moon, Palette, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useEffect, useState } from 'react';

export function AppearanceSettingsSection() {
  const t = useTranslations('settings.appearance');
  const tDanger = useTranslations('settings.dangerZone');
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <div className='space-y-4 sm:space-y-6'>
        <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
          <CardHeader className='pb-4'>
            <CardTitle className='flex items-center space-x-2'>
              <Palette className='w-5 h-5' />
              <span>{t('title')}</span>
            </CardTitle>
            <CardDescription>
              {t('description')}
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-6'>
            <div className='animate-pulse'>
              <div className='h-4 bg-muted rounded w-16 mb-3'></div>
              <div className='grid grid-cols-3 gap-3'>
                {[1, 2, 3].map((i) => (
                  <div key={i} className='h-20 bg-muted rounded-lg'></div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className='space-y-4 sm:space-y-6'>
      <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
        <CardHeader className='pb-4'>
          <CardTitle className='flex items-center space-x-2'>
            <Palette className='w-5 h-5' />
            <span>{t('title')}</span>
          </CardTitle>
          <CardDescription>
            {t('description')}
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-6'>
          <div className='space-y-4'>
            <div className='space-y-3'>
              <Label className='text-sm font-medium'>{t('theme.label')}</Label>
              <div className='grid grid-cols-3 gap-3'>
                {[
                  { value: 'light', labelKey: 'light', icon: Sun },
                  { value: 'dark', labelKey: 'dark', icon: Moon },
                  { value: 'system', labelKey: 'system', icon: Monitor },
                ].map((themeOption) => {
                  const IconComponent = themeOption.icon;
                  const isSelected = theme === themeOption.value;
                  return (
                    <button
                      key={themeOption.value}
                      onClick={() => setTheme(themeOption.value)}
                      className={`flex flex-col items-center space-y-2 p-4 border rounded-lg transition-all duration-200 ${
                        isSelected
                          ? 'border-primary bg-primary/10 text-primary shadow-sm'
                          : 'border-border hover:bg-muted/50 hover:border-primary/50'
                      }`}
                    >
                      <IconComponent className={`w-6 h-6 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                      <span className={`text-sm font-medium ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                        {t(`theme.${themeOption.labelKey}`)}
                      </span>
                      {isSelected && (
                        <div className='w-2 h-2 bg-primary rounded-full'></div>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className='text-xs text-muted-foreground mt-2'>
                {theme === 'system'
                  ? t('theme.systemMatches')
                  : t('theme.currentTheme', { theme: theme ?? 'light' })
                }
              </p>
            </div>
          </div>
        </CardContent>
            </Card>

      <Card className='border-red-200 dark:border-red-900/50'>
        <CardHeader>
          <CardTitle className='text-red-600 dark:text-red-500'>{tDanger('title')}</CardTitle>
          <CardDescription>
            {tDanger('description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className='flex items-center justify-between p-4 border border-red-200 dark:border-red-900/50 rounded-lg bg-red-50 dark:bg-red-950/20'>
            <div className='space-y-1'>
              <p className='font-medium text-red-900 dark:text-red-100'>{tDanger('deleteAccount.label')}</p>
              <p className='text-sm text-red-700 dark:text-red-300'>
                {tDanger('deleteAccount.description')}
              </p>
            </div>
            <DeleteAccountDialog />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
