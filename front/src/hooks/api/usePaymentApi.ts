'use client';

import { UseMutationResult, UseQueryResult, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { httpGet, httpPost } from '@/lib/api';
import { ISubscription, SubscriptionPlan } from '@/types/subscription.types';
import { useSubscriptionStore } from '@/store/subscription.store';

// Types for API responses
type CreateCheckoutSessionResponse = {
  sessionId: string;
  url: string | null;
};

type VerifySessionResponse = {
  subscription: ISubscription;
  message: string;
};

type CreatePortalSessionResponse = {
  url: string;
};

/**
 * Get subscription status query hook
 */
export const useSubscriptionStatus = (enabled = true): UseQueryResult<ISubscription, Error> => {
  return useQuery({
    queryKey: ['payment', 'subscriptionStatus'],
    queryFn: () => httpGet<ISubscription>('/payment/status'),
    enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
};

/**
 * Create checkout session mutation hook
 */
export const useCreateCheckoutSession = (): UseMutationResult<
  CreateCheckoutSessionResponse,
  Error,
  { plan: SubscriptionPlan }
> => {
  return useMutation({
    mutationFn: ({ plan }: { plan: SubscriptionPlan }) =>
      httpPost<CreateCheckoutSessionResponse>('/payment/create-checkout-session', { plan }),

    onSuccess: (data) => {
      if (data.url) {
        // Redirect to Stripe Checkout
        window.location.href = data.url;
      } else {
        toast.error('Failed to create checkout session');
      }
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to create checkout session';
      toast.error(errorMessage);
    },
  });
};

/**
 * Verify payment session mutation hook
 */
export const useVerifySession = (): UseMutationResult<
  VerifySessionResponse,
  Error,
  { sessionId: string }
> => {
  const queryClient = useQueryClient();
  const { setSubscription, closePaymentModal } = useSubscriptionStore();

  return useMutation({
    mutationFn: ({ sessionId }: { sessionId: string }) =>
      httpPost<VerifySessionResponse>('/payment/verify-session', { sessionId }),

    onSuccess: (data) => {
      // Update subscription store
      setSubscription(data.subscription);

      // Close payment modal
      closePaymentModal();

      // Invalidate subscription status query
      queryClient.invalidateQueries({ queryKey: ['payment', 'subscriptionStatus'] });

      toast.success(data.message || 'Subscription activated successfully!');
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Payment verification failed';
      toast.error(errorMessage);
    },
  });
};

/**
 * Create Customer Portal session mutation hook
 */
export const useCreatePortalSession = (): UseMutationResult<
  CreatePortalSessionResponse,
  Error,
  void
> => {
  return useMutation({
    mutationFn: () => httpPost<CreatePortalSessionResponse>('/payment/create-portal-session'),

    onSuccess: (data) => {
      if (data.url) {
        // Redirect to Stripe Customer Portal
        window.location.href = data.url;
      } else {
        toast.error('Failed to create portal session');
      }
    },

    onError: (error: Error) => {
      const errorMessage = error.message || 'Failed to create portal session';
      toast.error(errorMessage);
    },
  });
};

// Combined return type
type UsePaymentApiReturn = {
  createCheckoutSession: UseMutationResult<CreateCheckoutSessionResponse, Error, { plan: SubscriptionPlan }>;
  verifySession: UseMutationResult<VerifySessionResponse, Error, { sessionId: string }>;
  createPortalSession: UseMutationResult<CreatePortalSessionResponse, Error, void>;
  subscriptionStatus: UseQueryResult<ISubscription, Error>;
  isLoading: boolean;
  isCheckoutLoading: boolean;
  isVerifyLoading: boolean;
  isPortalLoading: boolean;
  initiateCheckout: (variables: { plan: SubscriptionPlan }) => void;
  verifyPayment: (variables: { sessionId: string }) => void;
  openCustomerPortal: () => void;
};

/**
 * Combined payment API hook for convenience
 */
export const usePaymentApi = (): UsePaymentApiReturn => {
  const createCheckoutSession = useCreateCheckoutSession();
  const verifySession = useVerifySession();
  const createPortalSession = useCreatePortalSession();
  const subscriptionStatus = useSubscriptionStatus();

  return {
    // Mutations
    createCheckoutSession,
    verifySession,
    createPortalSession,

    // Query
    subscriptionStatus,

    // Loading states
    isLoading:
      createCheckoutSession.isPending ||
      verifySession.isPending ||
      createPortalSession.isPending,
    isCheckoutLoading: createCheckoutSession.isPending,
    isVerifyLoading: verifySession.isPending,
    isPortalLoading: createPortalSession.isPending,

    // Actions
    initiateCheckout: createCheckoutSession.mutate,
    verifyPayment: verifySession.mutate,
    openCustomerPortal: createPortalSession.mutate,
  };
};

export default usePaymentApi;
