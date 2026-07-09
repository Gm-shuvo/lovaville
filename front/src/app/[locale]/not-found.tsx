'use client';

import { useTranslations } from 'next-intl';

export default function NotFound() {
  const t = useTranslations('errors.notFound');

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">{t('title')}</h1>
        <p className="text-muted-foreground">{t('message')}</p>
      </div>
    </div>
  );
}
