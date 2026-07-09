'use client';

/**
 * PaymentModal Component
 * Displays subscription pricing options and blocks access for unpaid users
 */

import { useState } from 'react';
import { X, Check, Loader2 } from 'lucide-react';
import { useSubscriptionStore } from '@/store/subscription.store';
import { PRICING_OPTIONS, SubscriptionPlan } from '@/types/subscription.types';
import { useCreateCheckoutSession } from '@/hooks/api/usePaymentApi';
import { isPaywallEnabled } from '@/config/feature-flags';

export const PaymentModal = () => {
  const { isPaymentModalOpen } = useSubscriptionStore();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>(
    SubscriptionPlan.QUARTERLY
  );

  const { mutate: createCheckoutSession, isPending: isLoading } = useCreateCheckoutSession();
  const paywallEnabled = isPaywallEnabled();

  if (!paywallEnabled) return null;
  if (!isPaymentModalOpen) return null;

  const handleSubscribe = () => {
    createCheckoutSession({ plan: selectedPlan });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop - Non-dismissible */}
      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm" />

      {/* Modal Content */}
      <div className="relative z-10 w-full max-w-4xl mx-4 bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden">
        {/* Close Button - Disabled (user must subscribe) */}
        <button
          type="button"
          disabled
          className="absolute top-4 right-4 p-2 text-gray-400 cursor-not-allowed opacity-50"
          aria-label="Close modal"
        >
          <X className="w-6 h-6" />
        </button>

        {/* Header */}
        <div className="px-8 pt-8 pb-6 text-center border-b border-gray-200 dark:border-gray-800">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Débloquez toutes les fonctionnalités
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Choisissez votre plan pour accéder à Circle of Friends Plus
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="px-8 py-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PRICING_OPTIONS.map((option) => {
              const isSelected = selectedPlan === option.id;
              const isPopular = option.popular;

              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelectedPlan(option.id)}
                  className={`
                    relative p-6 rounded-xl border-2 transition-all duration-200 text-left
                    ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/20 shadow-lg scale-105'
                        : 'border-gray-200 dark:border-gray-700 hover:border-blue-400 dark:hover:border-blue-600'
                    }
                  `}
                >
                  {/* Popular Badge */}
                  {isPopular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="px-3 py-1 text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-purple-600 rounded-full">
                        Populaire
                      </span>
                    </div>
                  )}

                  {/* Plan Name */}
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                    {option.name}
                  </h3>

                  {/* Price */}
                  <div className="mb-4">
                    <span className="text-4xl font-bold text-gray-900 dark:text-white">
                      {option.price.toFixed(2)}€
                    </span>
                    <span className="text-gray-600 dark:text-gray-400 ml-2">
                      {option.duration}
                    </span>
                  </div>

                  {/* Savings */}
                  {option.savings && (
                    <p className="text-sm font-medium text-green-600 dark:text-green-400 mb-4">
                      {option.savings}
                    </p>
                  )}

                  {/* Features */}
                  <ul className="space-y-2 mb-4">
                    {[
                      'Accès complet à toutes les fonctionnalités',
                      'Messagerie illimitée',
                      'Création de groupes',
                      'Support prioritaire',
                    ].map((feature, index) => (
                      <li
                        key={index}
                        className="flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300"
                      >
                        <Check className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Selection Indicator */}
                  {isSelected && (
                    <div className="mt-4 flex items-center justify-center gap-2 text-blue-600 dark:text-blue-400 font-medium">
                      <Check className="w-5 h-5" />
                      <span>Sélectionné</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-8 pb-8">
          <button
            type="button"
            onClick={handleSubscribe}
            disabled={isLoading}
            className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Chargement...</span>
              </>
            ) : (
              <span>S&apos;abonner maintenant</span>
            )}
          </button>

          <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-4">
            Paiement sécurisé via Stripe • Annulation à tout moment
          </p>
        </div>
      </div>
    </div>
  );
};
