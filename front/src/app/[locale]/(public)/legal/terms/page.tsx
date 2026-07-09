'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function TermsPage() {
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
            Conditions Générales d&apos;Utilisation – Lovaville / General Terms
            of Use – Lovaville
          </h1>

          <p className="text-center text-muted-foreground mb-8">
            Dernière mise à jour : 15 octobre 2025 / Last updated: October 15,
            2025
          </p>

          <div className="space-y-8 text-foreground">
            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 1 – Objet et acceptation des CGU / Purpose and
                Acceptance of the Terms of Use
              </h2>
              <p className="leading-relaxed">
                Les présentes CGU définissent les conditions d&apos;accès et
                d&apos;utilisation du réseau social Lovaville, édité par
                MODERERING SAS. L&apos;utilisation implique l&apos;acceptation
                des présentes conditions. / These Terms define the access and
                usage conditions of Lovaville, operated by MODERERING SAS.
                Using the service constitutes acceptance of these Terms.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 2 – Informations légales / Legal Information
              </h2>
              <p className="leading-relaxed">
                Éditeur : MODERERING SAS – 31 Rue Fernand Pelloutier, 92110
                Clichy – RCS Nanterre – Capital 1 500€ – Directeur : Alexandre
                Sossou – Contact : contact@moderering.com – Hébergeur : AWS
                LLC, Seattle, USA – Juridiction : Tribunal judiciaire de
                Nanterre. / Publisher: MODERERING SAS – 31 Rue Fernand
                Pelloutier, 92110 Clichy, France – Director: Alexandre Sossou –
                Contact: contact@moderering.com – Host: AWS LLC, Seattle, USA –
                Jurisdiction: Nanterre Court, France.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 3 – Accès au service / Access to the Service
              </h2>
              <p className="leading-relaxed">
                Lovaville est réservé aux majeurs (18+). Abonnement payant : 1
                mois 9,99€, 3 mois 26,99€, 1 an 99,99€. Paiement via Stripe. /
                Lovaville is for adults (18+). Paid subscriptions: 1 month
                €9.99, 3 months €26.99, 1 year €99.99. Payment via Stripe.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 4 – Fonctionnement et contenus / Platform Use and
                Content
              </h2>
              <p className="leading-relaxed">
                Profils, messagerie, publications, modération IA + humaine.
                Contenus pornographiques, violents, haineux, politiques,
                racistes ou sexistes interdits. / Profiles, messaging, posts, AI
                + human moderation. Pornographic, violent, hateful, political,
                racist or sexist content is prohibited.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 5 – Données personnelles / Personal Data
              </h2>
              <p className="leading-relaxed">
                MODERERING est responsable du traitement. Données hébergées en
                Europe (AWS). Droits : accès, rectification, suppression. Pas de
                DPO. Contact : contact@moderering.com. / MODERERING is data
                controller. Data hosted in Europe (AWS). Rights: access,
                rectification, deletion. No DPO yet. Contact:
                contact@moderering.com.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 6 – Abonnements et paiement / Subscriptions and Payment
              </h2>
              <p className="leading-relaxed">
                Abonnement non transférable, renouvellement automatique,
                résiliation possible avant échéance. Pas de droit de
                rétractation une fois le service démarré. / Subscription
                non-transferable, auto-renewal unless cancelled. No withdrawal
                right once service starts.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 7 – Responsabilités / Liability
              </h2>
              <p className="leading-relaxed">
                MODERERING n&apos;est pas responsable des contenus utilisateurs
                ou interruptions temporaires. / MODERERING is not liable for
                user content or service interruptions.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 8 – Propriété intellectuelle / Intellectual Property
              </h2>
              <p className="leading-relaxed">
                Lovaville, son logo et ses contenus sont protégés. Toute
                reproduction non autorisée est interdite. / Lovaville, its logo
                and content are protected. Unauthorized use is prohibited.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 9 – Suspension de compte / Account Suspension
              </h2>
              <p className="leading-relaxed">
                Tout compte violant les CGU peut être suspendu ou supprimé. /
                Any account breaching the Terms may be suspended or deleted.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 10 – Modifications / Modifications
              </h2>
              <p className="leading-relaxed">
                Les CGU peuvent être modifiées à tout moment. L&apos;utilisation
                continue vaut acceptation. / Terms may be updated anytime.
                Continued use implies acceptance.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold mb-4">
                Article 11 – Droit applicable / Applicable Law
              </h2>
              <p className="leading-relaxed">
                Droit français. Juridiction : Tribunal judiciaire de Nanterre.
                Version française prévalente. / French law applies.
                Jurisdiction: Nanterre Court, France. French version prevails.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
