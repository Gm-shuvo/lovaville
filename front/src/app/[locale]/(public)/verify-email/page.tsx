import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { generatePageMetadata } from '@/config/seo.config';
import VerifyEmailPage from '@/components/auth/VerifyEmailPage';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('verifyEmail.metadata');

  return generatePageMetadata({
    title: t('title'),
    description: t('description'),
    path: '/verify-email',
    keywords: ['verification', 'email', 'activation', 'account'],
  });
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20">
          <div className="p-4 bg-gradient-to-br from-purple-500 to-indigo-500 rounded-2xl shadow-lg shadow-purple-500/30">
            <Loader2 className="h-8 w-8 animate-spin text-white" />
          </div>
        </div>
      }
    >
      <VerifyEmailPage />
    </Suspense>
  );
}
