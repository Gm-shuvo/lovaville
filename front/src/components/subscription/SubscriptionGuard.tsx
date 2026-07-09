'use client';

import { useEffect, useRef } from 'react';
import { useSubscriptionStore } from '@/store/subscription.store';
import { useIsAuthenticated } from '@/store/authStore';
import { isPaywallEnabled } from '@/config/feature-flags';

export const SubscriptionGuard = () => {
  const {
    hasSubscriptionAccess,
    openPaymentModal,
    closePaymentModal,
    subscription,
    isLoading,
  } = useSubscriptionStore();
  const isAuthenticated = useIsAuthenticated();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const paywallEnabled = isPaywallEnabled();

  useEffect(() => {
    if (!paywallEnabled) return;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    if (!isAuthenticated || isLoading) {
      return;
    }

    timeoutRef.current = setTimeout(() => {
      if (!hasSubscriptionAccess()) {
        openPaymentModal();
      } else {
        closePaymentModal();
      }
    }, 300);

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [
    isAuthenticated,
    isLoading,
    subscription,
    hasSubscriptionAccess,
    openPaymentModal,
    closePaymentModal,
    paywallEnabled,
  ]);

  if (!paywallEnabled) return null;

  const isBlocked = isAuthenticated && !isLoading && !hasSubscriptionAccess();

  if (!isBlocked) return null;

  return (
    <div
      className='fixed inset-0 z-40 cursor-not-allowed'
      style={{ pointerEvents: 'auto' }}
      onClick={e => {
        e.preventDefault();
        e.stopPropagation();
        openPaymentModal();
      }}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openPaymentModal();
        }
      }}
      role='button'
      tabIndex={0}
      aria-label="Débloquer l'accès"
    />
  );
};
