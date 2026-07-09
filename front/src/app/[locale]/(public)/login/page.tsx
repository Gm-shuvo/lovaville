import type { Metadata } from 'next';
import AuthPage from '@/components/auth/AuthPage';
import { generatePageMetadata } from '@/config/seo.config';
import { getTranslations } from 'next-intl/server';

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'metadata.login' });

  return generatePageMetadata({
    title: t('title'),
    description: t('description'),
    path: '/login',
    keywords: t.raw('keywords') as string[],
  });
}

export default AuthPage;
