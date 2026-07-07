'use client';

import { useEffect, useRef } from 'react';
import { hasConsent } from '@/lib/cookie-consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Google Analytics Configuration
 * Set your GA4 Measurement ID here when ready to use
 */
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';

/**
 * Initialize Google Analytics gtag function
 */
const initGtag = () => {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
};

/**
 * Load Google Analytics script dynamically
 */
const loadGoogleAnalytics = (measurementId: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    // Check if already loaded
    if (document.querySelector(`script[src*="googletagmanager.com/gtag/js"]`)) {
      console.log('📊 Google Analytics already loaded');
      resolve();
      return;
    }

    console.log('📊 Loading Google Analytics...');

    // Create script element
    const script = document.createElement('script');
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    script.async = true;

    script.onload = () => {
      // Initialize gtag
      initGtag();

      // Configure GA
      window.gtag?.('js', new Date());
      window.gtag?.('config', measurementId, {
        anonymize_ip: true, // RGPD compliance - anonymize IP addresses
        cookie_flags: 'SameSite=None;Secure', // Security flags
      });

      console.log('✅ Google Analytics loaded and configured');
      resolve();
    };

    script.onerror = () => {
      console.error('❌ Failed to load Google Analytics');
      reject(new Error('Failed to load Google Analytics'));
    };

    document.head.appendChild(script);
  });
};

/**
 * Remove Google Analytics script and cookies
 */
const unloadGoogleAnalytics = () => {
  // Remove GA script
  const scripts = document.querySelectorAll('script[src*="googletagmanager.com"]');
  scripts.forEach((script) => script.remove());

  // Clear GA cookies
  const gaCookies = ['_ga', '_gat', '_gid'];
  gaCookies.forEach((cookieName) => {
    document.cookie = `${cookieName}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
  });

  // Clear dataLayer
  if (window.dataLayer) {
    window.dataLayer = [];
  }

  console.log('🧹 Google Analytics unloaded and cookies cleared');
};

/**
 * Custom hook for Google Analytics with RGPD-compliant consent management
 *
 * Features:
 * - Only loads GA script if user has given consent
 * - Automatically removes GA if consent is revoked
 * - Listens to consent changes in real-time
 * - IP anonymization enabled by default (RGPD compliance)
 *
 * Usage:
 * ```tsx
 * // In your root layout or component
 * useGoogleAnalytics();
 * ```
 *
 * @returns void
 */
export const useGoogleAnalytics = () => {
  const isInitialized = useRef(false);

  useEffect(() => {
    // Only run in browser
    if (typeof window === 'undefined') return;

    // Check if GA Measurement ID is configured
    if (!GA_MEASUREMENT_ID) {
      console.warn('⚠️ Google Analytics Measurement ID not configured');
      console.warn('💡 Set NEXT_PUBLIC_GA_MEASUREMENT_ID in your .env file to enable GA');
      return;
    }

    // Check initial consent
    const hasAnalyticsConsent = hasConsent('analytics');

    if (hasAnalyticsConsent && !isInitialized.current) {
      loadGoogleAnalytics(GA_MEASUREMENT_ID)
        .then(() => {
          isInitialized.current = true;
        })
        .catch((error) => {
          console.error('Failed to initialize Google Analytics:', error);
        });
    }

    // Listen for consent changes
    const handleConsentChange = (event: Event) => {
      const customEvent = event as CustomEvent;
      const consentRecord = customEvent.detail;

      if (!consentRecord) {
        // Consent cleared - unload GA
        if (isInitialized.current) {
          unloadGoogleAnalytics();
          isInitialized.current = false;
        }
        return;
      }

      const analyticsEnabled = consentRecord.consent?.analytics ?? false;

      if (analyticsEnabled && !isInitialized.current) {
        // Load GA
        loadGoogleAnalytics(GA_MEASUREMENT_ID)
          .then(() => {
            isInitialized.current = true;
          })
          .catch((error) => {
            console.error('Failed to load Google Analytics:', error);
          });
      } else if (!analyticsEnabled && isInitialized.current) {
        // Unload GA
        unloadGoogleAnalytics();
        isInitialized.current = false;
      }
    };

    window.addEventListener('consentChanged', handleConsentChange);

    return () => {
      window.removeEventListener('consentChanged', handleConsentChange);
    };
  }, []);
};

/**
 * Track a custom event (only if consent given)
 *
 * @param eventName - Name of the event
 * @param eventParams - Event parameters
 *
 * Usage:
 * ```tsx
 * trackEvent('button_click', { button_name: 'signup' });
 * ```
 */
export const trackEvent = (eventName: string, eventParams?: Record<string, unknown>) => {
  if (!hasConsent('analytics')) {
    console.log(`📊 Event "${eventName}" not tracked - no analytics consent`);
    return;
  }

  if (!window.gtag) {
    console.warn('⚠️ Google Analytics not loaded yet');
    return;
  }

  window.gtag('event', eventName, eventParams);
  console.log(`📊 Event tracked: ${eventName}`, eventParams);
};

/**
 * Track a page view (only if consent given)
 *
 * @param pageTitle - Page title
 * @param pagePath - Page path
 *
 * Usage:
 * ```tsx
 * trackPageView('Home Page', '/');
 * ```
 */
export const trackPageView = (pageTitle: string, pagePath: string) => {
  if (!hasConsent('analytics')) {
    return;
  }

  if (!window.gtag) {
    console.warn('⚠️ Google Analytics not loaded yet');
    return;
  }

  window.gtag('event', 'page_view', {
    page_title: pageTitle,
    page_path: pagePath,
  });
};
