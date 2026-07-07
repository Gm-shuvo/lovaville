'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function PrivacyPage() {
  const t = useTranslations('legal');

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20 py-12 px-4 sm:px-6 lg:px-8">
      {/* Decorative blur circles */}
      <div className="fixed top-0 right-0 w-96 h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-96 h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="mx-auto max-w-4xl relative z-10">
        {/* Back to Home Button */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6 group"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          {t('backToHome')}
        </Link>

        <div className="rounded-xl bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border border-purple-200/50 dark:border-purple-800/50 p-8 shadow-xl shadow-purple-500/5">
          <h1 className="mb-8 text-4xl font-bold text-center text-foreground">
            POLITIQUE DE CONFIDENTIALITÉ / PRIVACY POLICY
          </h1>

          <h2 className="text-2xl font-semibold text-center mb-4 text-foreground">
            Lovaville – MODERERING SAS
          </h2>

          <p className="text-center text-muted-foreground mb-8">
            Dernière mise à jour / Last updated: 15 octobre 2025
          </p>

          <div className="space-y-8 text-foreground">
            <section>
              <h3 className="text-xl font-semibold mb-4">
                1. Responsable du traitement / Data Controller
              </h3>
              <p className="leading-relaxed">
                MODERERING SAS, 31 Rue Fernand Pelloutier, 92110 Clichy, France
                – Représentée par Alexandre Sossou, Président. Contact :
                contact@moderering.com. MODERERING SAS is the data controller
                for Lovaville.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                2. Données collectées / Data Collected
              </h3>
              <p className="leading-relaxed">
                Lovaville collecte les données suivantes : identité, connexion,
                usage, paiement (via Stripe). Les numéros de carte ne sont
                jamais stockés. Lovaville collects identity, connection, usage,
                and payment data; card numbers are never stored.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                3. Finalités du traitement / Purpose of Processing
              </h3>
              <p className="leading-relaxed">
                Les données servent à gérer les comptes, sécuriser les
                contenus, traiter les paiements, améliorer le service, et
                communiquer avec les utilisateurs. Data are used to manage
                accounts, secure content, process payments, improve the
                service, and communicate with users.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                4. Base légale / Legal Basis
              </h3>
              <p className="leading-relaxed">
                Basée sur le contrat utilisateur, les obligations légales et
                l&apos;intérêt légitime de MODERERING. Based on user contract,
                legal obligations, and MODERERING&apos;s legitimate interest.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                5. Conservation des données / Data Retention
              </h3>
              <p className="leading-relaxed">
                Comptes inactifs supprimés après 24 mois. Données de
                facturation conservées 10 ans. Inactive accounts deleted after
                24 months. Billing data retained 10 years.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                6. Sous-traitants / Partners
              </h3>
              <p className="leading-relaxed">
                AWS (hébergement), Stripe (paiement), solution interne
                (modération IA). Tous conformes RGPD. AWS (hosting), Stripe
                (payment), internal AI moderation – all GDPR compliant.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                7. Transferts de données / Data Transfers
              </h3>
              <p className="leading-relaxed">
                Certains transferts vers les États-Unis (AWS, Stripe) encadrés
                par les Clauses Contractuelles Types (SCC). Some transfers to
                the US (AWS, Stripe) under Standard Contractual Clauses (SCC).
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                8. Droits des utilisateurs / User Rights
              </h3>
              <p className="leading-relaxed">
                Droits d&apos;accès, rectification, suppression, opposition,
                portabilité. Contact : contact@moderering.com. Users may
                access, correct, delete, object, or request data portability
                via contact@moderering.com.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                9. Sécurité / Security
              </h3>
              <p className="leading-relaxed">
                Chiffrement TLS, accès restreint, sauvegardes sécurisées,
                surveillance continue. TLS encryption, restricted access, secure
                backups, continuous monitoring.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                10. Cookies / Cookies
              </h3>
              <p className="leading-relaxed">
                Cookies techniques et analytiques uniquement. Aucun cookie
                publicitaire. Only technical and analytical cookies used. No
                advertising cookies.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                11. Modifications / Policy Updates
              </h3>
              <p className="leading-relaxed">
                La politique peut être mise à jour avec notification sur le
                site. Policy may be updated with notice on the website.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                12. Droit applicable / Governing Law
              </h3>
              <p className="leading-relaxed">
                Droit français – Tribunal de Nanterre. La version française
                prévaut. French law – Nanterre Court. French version prevails.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
