import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';
import { LanguageSwitcher } from '@/components/ui/language-switcher';

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-purple-50 via-white to-indigo-50 dark:from-gray-900 dark:via-purple-950/20 dark:to-indigo-950/20">
      <div className="fixed top-4 right-4 z-50">
        <LanguageSwitcher />
      </div>

      {/* Decorative blur circles */}
      <div className="fixed top-0 right-0 w-64 h-64 sm:w-96 sm:h-96 bg-purple-300/20 dark:bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="fixed bottom-0 left-0 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-300/20 dark:bg-indigo-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-6 lg:px-8 relative z-10">
        <div className="mx-auto w-full max-w-md">
          <ForgotPasswordForm />
        </div>
      </main>
    </div>
  );
}
