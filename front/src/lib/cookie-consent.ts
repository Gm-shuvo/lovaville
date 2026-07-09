/**
 * Cookie Consent Management System
 * RGPD-compliant cookie consent with granular control
 */

export type CookieCategory = 'essential' | 'analytics' | 'marketing';

export interface CookieConsent {
  essential: boolean;   // Always true (required for site functionality)
  analytics: boolean;   // Google Analytics
  marketing: boolean;   // Future marketing cookies (Meta Pixel, etc.)
}

export interface ConsentRecord {
  consent: CookieConsent;
  timestamp: string;
  version: string; // Policy version for audit trail
}

const CONSENT_STORAGE_KEY = 'cookie-consent';
const CONSENT_VERSION = '1.0'; // Increment when policy changes

/**
 * Default consent state (all optional cookies disabled)
 */
export const DEFAULT_CONSENT: CookieConsent = {
  essential: true,  // Always enabled
  analytics: false,
  marketing: false,
};

/**
 * Get current consent from localStorage
 */
export const getConsent = (): ConsentRecord | null => {
  if (typeof window === 'undefined') return null;

  try {
    const stored = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!stored) return null;

    const record: ConsentRecord = JSON.parse(stored);

    // Ensure essential is always true
    record.consent.essential = true;

    return record;
  } catch (error) {
    console.error('Failed to get cookie consent:', error);
    return null;
  }
};

/**
 * Save consent to localStorage with timestamp and version
 */
export const saveConsent = (consent: CookieConsent): void => {
  if (typeof window === 'undefined') return;

  try {
    const record: ConsentRecord = {
      consent: {
        ...consent,
        essential: true, // Force essential to always be true
      },
      timestamp: new Date().toISOString(),
      version: CONSENT_VERSION,
    };

    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));

    // Trigger custom event for consent change
    window.dispatchEvent(new CustomEvent('consentChanged', { detail: record }));

    console.log('✅ Cookie consent saved:', record);
  } catch (error) {
    console.error('Failed to save cookie consent:', error);
  }
};

/**
 * Check if user has given consent for a specific category
 */
export const hasConsent = (category: CookieCategory): boolean => {
  const record = getConsent();

  if (!record) {
    // No consent given yet - only essential cookies allowed
    return category === 'essential';
  }

  return record.consent[category];
};

/**
 * Accept all cookies
 */
export const acceptAllCookies = (): void => {
  saveConsent({
    essential: true,
    analytics: true,
    marketing: true,
  });
};

/**
 * Reject all optional cookies (keep only essential)
 */
export const rejectAllCookies = (): void => {
  saveConsent({
    essential: true,
    analytics: false,
    marketing: false,
  });
};

/**
 * Check if consent banner should be shown
 */
export const shouldShowConsentBanner = (): boolean => {
  return getConsent() === null;
};

/**
 * Clear consent (for testing or policy updates)
 */
export const clearConsent = (): void => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(CONSENT_STORAGE_KEY);
  window.dispatchEvent(new CustomEvent('consentChanged', { detail: null }));
};

/**
 * Get consent summary for display
 */
export const getConsentSummary = (): string => {
  const record = getConsent();

  if (!record) return 'No consent given';

  const enabled: string[] = [];
  if (record.consent.essential) enabled.push('Essential');
  if (record.consent.analytics) enabled.push('Analytics');
  if (record.consent.marketing) enabled.push('Marketing');

  return `Enabled: ${enabled.join(', ')}`;
};
