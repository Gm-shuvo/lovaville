'use client';

/**
 * Payment Cancel Page
 * Displayed when user cancels the payment process
 */

import { useRouter } from 'next/navigation';
import { XCircle, ArrowLeft, RefreshCw } from 'lucide-react';
import { useSubscriptionStore } from '@/store/subscription.store';
import { isPaywallEnabled } from '@/config/feature-flags';

export default function PaymentCancelPage() {
  const router = useRouter();
  const { openPaymentModal } = useSubscriptionStore();

  const handleRetry = () => {
    if (isPaywallEnabled()) {
      openPaymentModal();
    }
    router.push('/');
  };

  const handleGoBack = () => {
    router.push('/');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-yellow-50 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-md mx-4 text-center">
        {/* Cancel Icon */}
        <div className="relative mb-6">
          <div className="w-24 h-24 bg-orange-100 dark:bg-orange-900/20 rounded-full flex items-center justify-center mx-auto">
            <XCircle className="w-12 h-12 text-orange-600 dark:text-orange-400" />
          </div>
        </div>

        {/* Cancel Message */}
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
          Paiement annulé
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">
          Vous avez annulé le processus de paiement. Aucun montant n&apos;a été
          débité.
        </p>

        {/* Information Box */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 mb-8 shadow-lg text-left">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
            Pourquoi s&apos;abonner ?
          </h3>
          <ul className="space-y-2 text-gray-600 dark:text-gray-400">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 dark:text-blue-400 mt-1">✓</span>
              <span>Accédez à toutes les fonctionnalités premium</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 dark:text-blue-400 mt-1">✓</span>
              <span>Messagerie et groupes illimités</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 dark:text-blue-400 mt-1">✓</span>
              <span>Support prioritaire 24/7</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 dark:text-blue-400 mt-1">✓</span>
              <span>Annulation possible à tout moment</span>
            </li>
          </ul>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            type="button"
            onClick={handleRetry}
            className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-5 h-5" />
            <span>Réessayer le paiement</span>
          </button>

          <button
            type="button"
            onClick={handleGoBack}
            className="w-full py-4 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold rounded-xl transition-all duration-200 flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Retour au tableau de bord</span>
          </button>
        </div>

        <p className="text-sm text-gray-500 dark:text-gray-400 mt-6">
          Des questions ? Contactez notre support
        </p>
      </div>
    </div>
  );
}
