import type { Metadata } from 'next';

/**
 * SEO Configuration centrale pour Lovaville
 * Centralise toutes les métadonnées SEO de l'application
 */

export const siteConfig = {
  name: 'Lovaville',
  description: 'Connectez-vous avec vos amis et partagez vos moments de vie',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://lovaville.com',
  ogImage: '/icons/lovaville-logo.png',
  twitterImage: '/icons/TW-CVER.jpg',
  facebookImage: '/icons/FB-CVER.jpg',
  locale: 'fr_FR',
  defaultLocale: 'fr',
  alternateLocales: ['en'],
  themeColor: '#000000',
  author: {
    name: 'MODERERING SAS',
    email: 'contact@moderering.com',
  },
  company: {
    name: 'MODERERING SAS',
    address: '31 Rue Fernand Pelloutier, 92110 Clichy, France',
    phone: '',
    email: 'contact@moderering.com',
  },
  social: {
    twitter: '@lovaville',
    facebook: 'lovaville',
    instagram: 'lovaville',
  },
  keywords: [
    'réseau social',
    'amis',
    'partage',
    'communauté',
    'social network',
    'rencontres',
    'connexions',
    'messagerie',
    'France',
  ],
};

/**
 * Métadonnées de base pour toutes les pages
 */
export const baseMetadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  keywords: siteConfig.keywords,
  authors: [{ name: siteConfig.author.name }],
  creator: siteConfig.author.name,
  publisher: siteConfig.company.name,
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  icons: {
    icon: [
      { url: '/icons/favicon.svg', type: 'image/svg+xml' },
      { url: '/icons/favicon.ico' },
    ],
    apple: '/icons/lovaville-logo.png',
  },
  manifest: '/manifest.json',
  openGraph: {
    type: 'website',
    locale: siteConfig.locale,
    url: siteConfig.url,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: siteConfig.name,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: siteConfig.description,
    images: [siteConfig.twitterImage],
    creator: siteConfig.social.twitter,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    // Ajouter les codes de vérification Google Search Console, Bing, etc.
    // google: 'votre-code-google',
    // yandex: 'votre-code-yandex',
    // bing: 'votre-code-bing',
  },
};

/**
 * Génère les métadonnées pour une page spécifique
 */
export const generatePageMetadata = (params: {
  title?: string;
  description?: string;
  image?: string;
  path?: string;
  noIndex?: boolean;
  keywords?: string[];
}): Metadata => {
  const {
    title,
    description = siteConfig.description,
    image = siteConfig.ogImage,
    path = '',
    noIndex = false,
    keywords = siteConfig.keywords,
  } = params;

  const url = `${siteConfig.url}${path}`;

  return {
    title,
    description,
    keywords,
    openGraph: {
      type: 'website',
      locale: siteConfig.locale,
      url,
      title: title ?? siteConfig.name,
      description,
      siteName: siteConfig.name,
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: title ?? siteConfig.name,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: title ?? siteConfig.name,
      description,
      images: [image],
      creator: siteConfig.social.twitter,
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
        }
      : undefined,
    alternates: {
      canonical: url,
    },
  };
};

/**
 * Métadonnées pour les pages légales
 */
export const legalPageMetadata = (
  title: string,
  description: string,
): Metadata =>
  generatePageMetadata({
    title,
    description,
    path: `/legal/${title.toLowerCase().replace(/\s+/g, '-')}`,
    noIndex: false, // Les pages légales doivent être indexées
  });

/**
 * Métadonnées pour les pages authentifiées (non indexées)
 */
export const protectedPageMetadata = (
  title: string,
  description?: string,
): Metadata =>
  generatePageMetadata({
    title,
    description,
    noIndex: true, // Les pages protégées ne doivent pas être indexées
  });
