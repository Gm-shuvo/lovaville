'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

export default function CookiesPage() {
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
            POLITIQUE RELATIVE AUX COOKIES / COOKIE POLICY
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
                1. Objet / Purpose
              </h3>
              <p className="leading-relaxed">
                La présente politique décrit l&apos;utilisation des cookies sur
                le site Lovaville. This policy explains how cookies are used on
                the Lovaville website.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                2. Qu&apos;est-ce qu&apos;un cookie ? / What is a Cookie?
              </h3>
              <p className="leading-relaxed">
                Un cookie est un petit fichier texte stocké sur votre appareil
                pour assurer le bon fonctionnement du site, mesurer
                l&apos;audience ou améliorer l&apos;expérience utilisateur. A
                cookie is a small text file stored on your device to ensure
                site functionality, measure audience, or enhance user
                experience.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                3. Types de cookies utilisés / Types of Cookies Used
              </h3>
              <p className="leading-relaxed mb-4">
                • Cookies strictement nécessaires : indispensables au
                fonctionnement du site (authentification, sécurité, sessions, paiements sécurisés via Stripe).
                • Cookies analytiques : utilisés pour mesurer la fréquentation
                via Google Analytics. Aucun cookie publicitaire n&apos;est
                utilisé.
              </p>
              <p className="leading-relaxed">
                • Strictly necessary cookies: essential for operation
                (authentication, security, sessions, secure payments via Stripe). • Analytical cookies: used
                for traffic measurement via Google Analytics. No advertising
                cookies are used.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                4. Outil d&apos;analyse / Analytics Tool
              </h3>
              <p className="leading-relaxed">
                Lovaville utilise Google Analytics pour analyser les
                statistiques d&apos;audience. Les adresses IP sont anonymisées
                avant stockage. Google peut transférer certaines données aux
                États-Unis conformément aux Clauses Contractuelles Types (SCC).
                Lovaville uses Google Analytics with IP anonymization. Google
                may transfer certain data to the United States under Standard
                Contractual Clauses (SCC).
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                5. Durée de conservation / Retention Period
              </h3>
              <p className="leading-relaxed mb-4">
                • Cookies essentiels : durée de session ou jusqu&apos;à 12 mois.
                • Cookies analytiques : jusqu&apos;à 13 mois.
              </p>
              <p className="leading-relaxed">
                • Essential cookies: session duration or up to 12 months. •
                Analytical cookies: up to 13 months.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                6. Consentement / Consent
              </h3>
              <p className="leading-relaxed">
                Lors de votre première visite, un bandeau de consentement
                s&apos;affiche pour accepter ou refuser les cookies. Vous pouvez
                modifier vos choix à tout moment via le lien « Gérer mes cookies
                » disponible en bas de page. When first visiting the site, a
                consent banner appears allowing you to accept or refuse cookies.
                You can change your preferences at any time via the
                &apos;Manage Cookies&apos; link at the bottom of the page.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                7. Gestion des cookies / Managing Cookies
              </h3>
              <p className="leading-relaxed">
                Vous pouvez configurer votre navigateur pour bloquer tout ou
                partie des cookies, ou pour être alerté lors de leur dépôt.
                Toutefois, certaines fonctionnalités du site peuvent ne plus
                être disponibles. You may configure your browser to block all or
                some cookies, or to be alerted when they are set. However, some
                site features may no longer function properly.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                8. Contact / Contact
              </h3>
              <p className="leading-relaxed">
                Pour toute question relative à l&apos;utilisation des cookies,
                contactez : contact@moderering.com. For any question regarding
                cookie use, please contact: contact@moderering.com.
              </p>
            </section>

            <section>
              <h3 className="text-xl font-semibold mb-4">
                9. Droit applicable / Governing Law
              </h3>
              <p className="leading-relaxed">
                Cette politique est soumise au droit français et relève de la
                compétence exclusive du Tribunal de Nanterre. This policy is
                governed by French law and falls under the exclusive
                jurisdiction of the Nanterre Court.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
