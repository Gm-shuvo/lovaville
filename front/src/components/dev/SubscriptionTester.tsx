'use client';

/**
 * SubscriptionTester Component
 * Development-only component to test subscription states
 *
 * Usage: Add this component to your layout during development
 */

import { useState } from 'react';
import { useSubscription } from '@/hooks/useSubscription';
import { mockSubscriptions } from '@/utils/subscription-test';
import { ChevronDown, ChevronUp } from 'lucide-react';

export const SubscriptionTester = () => {
  const [isOpen, setIsOpen] = useState(false);
  const {
    subscription,
    isActive,
    isExpired,
    setSubscription,
    openPaymentModal,
  } = useSubscription();

  // Hide in production
  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-[100] w-80">
      {/* Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-t-lg font-semibold flex items-center justify-between shadow-lg"
      >
        <span>🧪 Subscription Tester</span>
        {isOpen ? (
          <ChevronDown className="w-5 h-5" />
        ) : (
          <ChevronUp className="w-5 h-5" />
        )}
      </button>

      {/* Panel */}
      {isOpen && (
        <div className="bg-white dark:bg-gray-800 border border-purple-600 rounded-b-lg shadow-2xl p-4 space-y-3">
          {/* Current State */}
          <div className="pb-3 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
              Current State
            </h3>
            <div className="text-xs space-y-1">
              <p className="text-gray-600 dark:text-gray-400">
                Status:{' '}
                <span
                  className={`font-semibold ${
                    isActive
                      ? 'text-green-600'
                      : isExpired
                        ? 'text-red-600'
                        : 'text-orange-600'
                  }`}
                >
                  {subscription?.status ?? 'FREE'}
                </span>
              </p>
              {subscription?.plan && (
                <p className="text-gray-600 dark:text-gray-400">
                  Plan: <span className="font-semibold">{subscription.plan}</span>
                </p>
              )}
            </div>
          </div>

          {/* Test Actions */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
              Set State
            </h3>

            {Object.entries(mockSubscriptions).map(([key, value]) => (
              <button
                key={key}
                type="button"
                onClick={() => setSubscription(value)}
                className="w-full text-left px-3 py-2 text-xs bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded transition-colors"
              >
                {key.replace(/_/g, ' ').toUpperCase()}
              </button>
            ))}
          </div>

          {/* Modal Controls */}
          <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={openPaymentModal}
              className="w-full px-3 py-2 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded font-semibold transition-colors"
            >
              Open Payment Modal
            </button>
          </div>

          {/* Info */}
          <p className="text-[10px] text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-200 dark:border-gray-700">
            💡 This panel only shows in development
          </p>
        </div>
      )}
    </div>
  );
};
