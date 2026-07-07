export const isPaywallEnabled = (): boolean => {
  const raw = process.env.NEXT_PUBLIC_PAYWALL_ENABLED;

  if (raw === 'true') return true;
  if (raw === 'false') return false;

  // Safe default: only enforce paywall in production unless explicitly enabled.
  return process.env.NODE_ENV === 'production';
};

