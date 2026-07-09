'use client';

/**
 * Payment Success Page
 * Displayed after successful Stripe payment
 */

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle, Loader2, ArrowRight } from 'lucide-react';
import { useVerifySession } from '@/hooks/api/usePaymentApi';
import { LogCategory, logger } from '@/lib/logger';

export default function PaymentSuccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  const sessionId = searchParams?.get('session_id');

  const { mutate: verifySession, isPending: isVerifying } = useVerifySession();

  useEffect(() => {
    const verifyPayment = async () => {
      if (!sessionId) {
        setError('Session de paiement invalide');
        return;
      }

      try {
        // Verify payment with backend via mutation
        verifySession({ sessionId }, {
          onError: () => {
            setError('Erreur lors de la vérification du paiement');
          }
        });
      } catch (err) {
        logger.error(LogCategory.PAYMENT, 'Payment verification error', err);
        setError('Erreur lors de la vérification du paiement');
      }
    };

    verifyPayment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const handleContinue = () => {
    router.push('/');
  };

  if (isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800">
        <div className="text-center">
          <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Vérification du paiement...
          </h2>
          <p className="text-gray-600 dark:text-gray-400">
            Veuillez patienter quelques instants
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 dark:from-gray-900 dark:to-gray-800">
        <div className="max-w-md mx-4 text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg
              className="w-8 h-8 text-red-600"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            Erreur
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">{error}</p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-lg font-medium hover:bg-gray-800 dark:hover:bg-gray-100 transition-colors"
          >
            Retour au tableau de bord
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-blue-50 dark:from-gray-900 dark:to-gray-800">
      <div className="max-w-md mx-4 text-center">
        {/* Success Icon */}
        <div className="relative mb-6">
          <div className="w-24 h-24 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle className="w-12 h-12 text-green-600 dark:text-green-400" />
          </div>
          <div className="absolute inset-0 -z-10">
            <div className="w-24 h-24 bg-green-200 dark:bg-green-800/20 rounded-full animate-ping mx-auto opacity-20" />
          </div>
        </div>

        {/* Success Message */}
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
          Paiement réussi ! 🎉
        </h1>
        <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">
          Votre abonnement a été activé avec succès. Vous avez maintenant accès
          à toutes les fonctionnalités de Circle of Friends Plus.
        </p>

        {/* Features Unlocked */}
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 mb-8 shadow-lg">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Fonctionnalités débloquées :
          </h3>
          <ul className="space-y-3 text-left">
            {[
              'Messagerie illimitée',
              'Création de groupes',
              'Partage de fichiers',
              'Support prioritaire',
            ].map((feature, index) => (
              <li
                key={index}
                className="flex items-center gap-3 text-gray-700 dark:text-gray-300"
              >
                <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400 flex-shrink-0" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Continue Button */}
        <button
          type="button"
          onClick={handleContinue}
          className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold rounded-xl shadow-lg transition-all duration-200 flex items-center justify-center gap-2 group"
        >
          <span>Commencer à utiliser l&apos;application</span>
          <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
        </button>

        <p className="text-sm text-gray-500 dark:text-gray-400 mt-4">
          Un email de confirmation a été envoyé à votre adresse
        </p>
      </div>
    </div>
  );
}
