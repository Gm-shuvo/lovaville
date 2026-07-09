'use client';

import { useGoogleAnalytics } from '@/hooks/useGoogleAnalytics';

/**
 * Analytics Provider Component
 *
 * Initializes Google Analytics with RGPD-compliant consent management.
 * Only loads GA script if user has given consent for analytics cookies.
 *
 * Usage: Add to your root layout's Providers component
 */
export const AnalyticsProvider = () => {
  useGoogleAnalytics();

  // This component doesn't render anything, it just initializes GA
  return null;
};
