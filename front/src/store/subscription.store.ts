/**
 * Subscription Store
 * Manages subscription state and payment modal visibility
 */

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { ISubscription } from '@/types/subscription.types';
import { SubscriptionStatus } from '@/types/subscription.types';

interface ISubscriptionStore {
  subscription: ISubscription | null;
  isPaymentModalOpen: boolean;
  isLoading: boolean;

  // Actions
  setSubscription: (subscription: ISubscription | null) => void;
  openPaymentModal: () => void;
  closePaymentModal: () => void;
  setLoading: (isLoading: boolean) => void;
  hasActiveSubscription: () => boolean;
  hasSubscriptionAccess: () => boolean;
  reset: () => void;
}

const initialState = {
  subscription: null,
  isPaymentModalOpen: false,
  isLoading: false,
};

export const useSubscriptionStore = create<ISubscriptionStore>()(
  devtools(
    (set, get) => ({
      ...initialState,

      setSubscription: subscription => set({ subscription }),

      openPaymentModal: () => set({ isPaymentModalOpen: true }),

      closePaymentModal: () => set({ isPaymentModalOpen: false }),

      setLoading: isLoading => set({ isLoading }),

      hasActiveSubscription: () => {
        const { subscription } = get();
        return subscription?.status === SubscriptionStatus.ACTIVE;
      },

      hasSubscriptionAccess: () => {
        const { subscription } = get();
        return (
          subscription?.isExemptFromSubscription === true ||
          get().hasActiveSubscription()
        );
      },

      reset: () => set(initialState),
    }),
    { name: 'SubscriptionStore' },
  ),
);
