import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { Inter, JetBrains_Mono } from "next/font/google";
import { notFound } from 'next/navigation';
import { Toaster } from 'sonner';

import { CookieConsentBanner } from '@/components/ui/cookie-consent-banner';
import { CrispChatGlobal } from '@/components/support/CrispChatGlobal';
import { baseMetadata, siteConfig } from '@/config/seo.config';
import { routing } from '@/i18n/routing';
import { Providers } from '@/providers/Providers';
import "../globals.css";

const inter = Inter({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: 'swap',
});

export const metadata: Metadata = baseMetadata;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: siteConfig.themeColor,
};

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as 'fr' | 'en')) {
    notFound();
  }

  const messages = await getMessages();

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.name,
    url: siteConfig.url,
    description: siteConfig.description,
    inLanguage: locale,
    publisher: {
      '@type': 'Organization',
      name: siteConfig.company.name,
      email: siteConfig.company.email,
      address: {
        '@type': 'PostalAddress',
        streetAddress: '31 Rue Fernand Pelloutier',
        addressLocality: 'Clichy',
        postalCode: '92110',
        addressCountry: 'FR',
      },
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteConfig.url}/search?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <NextIntlClientProvider messages={messages}>
          <Providers>
            {children}

            <Toaster
              position="top-right"
              richColors
              closeButton
              duration={4000}
              className="mt-14"
            />

            <CookieConsentBanner />
            <CrispChatGlobal />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
