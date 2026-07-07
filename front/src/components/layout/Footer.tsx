'use client';

import { Link } from '@/i18n/routing';
import { useTranslations } from 'next-intl';

export const Footer = () => {
  const t = useTranslations('auth.footer');

  return (
    <footer className="mt-auto border-t bg-card/50 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-6">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          {/* Legal Links */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
            <Link
              href="/legal/terms"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {t('terms')}
            </Link>
            <span className="text-muted-foreground/30">•</span>
            <Link
              href="/legal/privacy"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {t('privacy')}
            </Link>
            <span className="text-muted-foreground/30">•</span>
            <Link
              href="/legal/cookies"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              {t('cookies')}
            </Link>
            <span className="text-muted-foreground/30">•</span>
            <Link
              href="/legal/cookie-preferences"
              className="text-muted-foreground transition-colors hover:text-foreground font-medium"
            >
              {t('manageCookies')}
            </Link>
          </div>

          {/* Created and moderated by */}
          <div className="text-sm text-muted-foreground">
            {t('createdBy')}{' '}
            <a
              href="https://www.moderering.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary font-medium hover:text-primary/80 transition-colors underline-offset-4 hover:underline"
            >
              moderering
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
