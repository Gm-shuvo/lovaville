/**
 * useSubscription Hook
 * Simplifies subscription state management and actions
 */

import { useSubscriptionStore } from '@/store/subscription.store';
import { SubscriptionStatus } from '@/types/subscription.types';

export const useSubscription = () => {
  const {
    subscription,
    isPaymentModalOpen,
    isLoading,
    setSubscription,
    openPaymentModal,
    closePaymentModal,
    setLoading,
    hasActiveSubscription,
    hasSubscriptionAccess,
    reset,
  } = useSubscriptionStore();
  const isSubscriptionExempt = subscription?.isExemptFromSubscription === true;

  const isActive = hasActiveSubscription();
  const hasAccess = hasSubscriptionAccess();
  const isFree = !hasAccess && subscription?.status === SubscriptionStatus.FREE;
  const isExpired =
    !hasAccess && subscription?.status === SubscriptionStatus.EXPIRED;

  return {
    // State
    subscription,
    isPaymentModalOpen,
    isLoading,
    isActive,
    isFree,
    isExpired,
    isSubscriptionExempt,
    hasAccess,

    // Actions
    setSubscription,
    openPaymentModal,
    closePaymentModal,
    setLoading,
    hasActiveSubscription,
    hasSubscriptionAccess,
    reset,
  };
};
