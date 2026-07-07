'use client';

/**
 * SubscriptionProvider Component
 * Fetches and manages subscription status on mount
 */

import { useEffect } from 'react';
import { useSubscriptionStatus } from '@/hooks/api/usePaymentApi';
import { useSubscriptionStore } from '@/store/subscription.store';
import { useAuthStore } from '@/store/authStore';

export const SubscriptionProvider = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuthStore();
  const { setSubscription, setLoading } = useSubscriptionStore();

  // Fetch subscription status when user is authenticated
  const { data: subscriptionData, isLoading, isError } = useSubscriptionStatus(isAuthenticated);

  useEffect(() => {
    setLoading(isLoading);

    if (subscriptionData && !isError) {
      setSubscription(subscriptionData);
    }
  }, [subscriptionData, isLoading, isError, setSubscription, setLoading]);

  return <>{children}</>;
};
