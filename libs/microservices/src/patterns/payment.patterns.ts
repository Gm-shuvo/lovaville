export const PAYMENT_PATTERNS = {
  // Checkout & Payment
  CREATE_CHECKOUT_SESSION: { cmd: 'create_checkout_session' },
  VERIFY_PAYMENT_SESSION: { cmd: 'verify_payment_session' },

  // Subscription Management
  GET_SUBSCRIPTION_STATUS: { cmd: 'get_subscription_status' },
  CREATE_PORTAL_SESSION: { cmd: 'create_portal_session' },
  CANCEL_SUBSCRIPTION: { cmd: 'cancel_subscription' },

  // Webhooks
  HANDLE_STRIPE_WEBHOOK: { cmd: 'handle_stripe_webhook' },
} as const;
