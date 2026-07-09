import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { siteConfig } from '@/config/seo.config';

/**
 * Root sitemap.xml - Sitemap index for all locales
 * Accessible at https://lovaville.com/sitemap.xml
 * https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = siteConfig.url;
  const currentDate = new Date().toISOString();

  // Static public pages (non-localized)
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 1,
    },
  ];

  // Localized routes for each supported locale
  const localizedRoutes: MetadataRoute.Sitemap = routing.locales.flatMap((locale) => {
    const localePrefix = locale === routing.defaultLocale ? '' : `/${locale}`;

    return [
      {
        url: `${baseUrl}${localePrefix}`,
        lastModified: currentDate,
        changeFrequency: 'daily',
        priority: 1,
        alternates: {
          languages: Object.fromEntries(
            routing.locales.map(loc => [
              loc,
              loc === routing.defaultLocale ? baseUrl : `${baseUrl}/${loc}`
            ])
          )
        }
      },
      {
        url: `${baseUrl}${localePrefix}/login`,
        lastModified: currentDate,
        changeFrequency: 'monthly',
        priority: 0.9,
      },
      {
        url: `${baseUrl}${localePrefix}/legal/terms`,
        lastModified: '2025-10-15',
        changeFrequency: 'monthly',
        priority: 0.5,
      },
      {
        url: `${baseUrl}${localePrefix}/legal/privacy`,
        lastModified: '2025-10-15',
        changeFrequency: 'monthly',
        priority: 0.5,
      },
      {
        url: `${baseUrl}${localePrefix}/legal/cookies`,
        lastModified: '2025-10-15',
        changeFrequency: 'monthly',
        priority: 0.5,
      },
      {
        url: `${baseUrl}${localePrefix}/legal/cookie-preferences`,
        lastModified: '2025-10-15',
        changeFrequency: 'yearly',
        priority: 0.3,
      },
    ];
  });

  return [...staticRoutes, ...localizedRoutes];
}
