import type { MetadataRoute } from 'next';
import { siteConfig } from '@/config/seo.config';

/**
 * Root robots.txt - Accessible at https://lovaville.com/robots.txt
 * https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        disallow: [
          '/api/',
          '/admin/',
          '/profile/',
          '/messages/',
          '/settings/',
          '/profile-setup/',
          '/pending-approval/',
          '/(protected)/',
          '/_test_disabled/',
          '/_next/',
          '/static/',
          '/icons/',
        ],
      },
      // Block AI scrapers
      {
        userAgent: 'GPTBot',
        disallow: '/',
      },
      {
        userAgent: 'ChatGPT-User',
        disallow: '/',
      },
      {
        userAgent: 'Google-Extended',
        disallow: '/',
      },
      {
        userAgent: 'CCBot',
        disallow: '/',
      },
      {
        userAgent: 'anthropic-ai',
        disallow: '/',
      },
      {
        userAgent: 'Claude-Web',
        disallow: '/',
      },
    ],
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
