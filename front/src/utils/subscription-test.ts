/**
 * Subscription Test Utilities
 * Helpers to test subscription functionality in development
 */

import { SubscriptionStatus, SubscriptionPlan } from '@/types/subscription.types';
import type { ISubscription } from '@/types/subscription.types';

/**
 * Mock subscription data for testing different states
 */
export const mockSubscriptions = {
  free: {
    status: SubscriptionStatus.FREE,
  } as ISubscription,

  active_monthly: {
    status: SubscriptionStatus.ACTIVE,
    plan: SubscriptionPlan.MONTHLY,
    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    stripeCustomerId: 'cus_test_123',
    stripeSubscriptionId: 'sub_test_123',
  } as ISubscription,

  active_quarterly: {
    status: SubscriptionStatus.ACTIVE,
    plan: SubscriptionPlan.QUARTERLY,
    currentPeriodEnd: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
    stripeCustomerId: 'cus_test_456',
    stripeSubscriptionId: 'sub_test_456',
  } as ISubscription,

  active_yearly: {
    status: SubscriptionStatus.ACTIVE,
    plan: SubscriptionPlan.YEARLY,
    currentPeriodEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    stripeCustomerId: 'cus_test_789',
    stripeSubscriptionId: 'sub_test_789',
  } as ISubscription,

  expired: {
    status: SubscriptionStatus.EXPIRED,
    plan: SubscriptionPlan.MONTHLY,
    currentPeriodEnd: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
    stripeCustomerId: 'cus_test_expired',
    stripeSubscriptionId: 'sub_test_expired',
  } as ISubscription,
};

/**
 * Test the subscription guard by setting different states
 * Use in browser console: window.testSubscription('free')
 */
export const testSubscriptionState = async (state: keyof typeof mockSubscriptions) => {
  if (typeof window === 'undefined') {
    console.error('This function can only be run in the browser');
    return;
  }

  const { useSubscriptionStore } = await import('@/store/subscription.store');
  const subscription = mockSubscriptions[state];

  useSubscriptionStore.getState().setSubscription(subscription);
  console.log(`✅ Subscription state set to: ${state}`, subscription);
};

/**
 * Open payment modal manually for testing
 */
export const testOpenPaymentModal = async () => {
  if (typeof window === 'undefined') {
    console.error('This function can only be run in the browser');
    return;
  }

  const { useSubscriptionStore } = await import('@/store/subscription.store');
  useSubscriptionStore.getState().openPaymentModal();
  console.log('✅ Payment modal opened');
};

/**
 * Close payment modal manually for testing
 */
export const testClosePaymentModal = async () => {
  if (typeof window === 'undefined') {
    console.error('This function can only be run in the browser');
    return;
  }

  const { useSubscriptionStore } = await import('@/store/subscription.store');
  useSubscriptionStore.getState().closePaymentModal();
  console.log('✅ Payment modal closed');
};

// Extend window interface
interface TestWindow extends Window {
  testSubscription: typeof testSubscriptionState;
  openPaymentModal: typeof testOpenPaymentModal;
  closePaymentModal: typeof testClosePaymentModal;
  mockSubscriptions: typeof mockSubscriptions;
}

// Expose to window for easy testing in browser console
if (typeof window !== 'undefined') {
  const testWindow = window as unknown as TestWindow;
  testWindow.testSubscription = testSubscriptionState;
  testWindow.openPaymentModal = testOpenPaymentModal;
  testWindow.closePaymentModal = testClosePaymentModal;
  testWindow.mockSubscriptions = mockSubscriptions;

  console.log(`
🧪 Subscription Test Utilities Loaded

Available commands:
- testSubscription('free') - Set user as FREE (no subscription)
- testSubscription('active_monthly') - Set as ACTIVE monthly subscriber
- testSubscription('active_quarterly') - Set as ACTIVE quarterly subscriber
- testSubscription('active_yearly') - Set as ACTIVE yearly subscriber
- testSubscription('expired') - Set as EXPIRED subscription
- openPaymentModal() - Open payment modal
- closePaymentModal() - Close payment modal
- mockSubscriptions - View all mock data
  `);
}
