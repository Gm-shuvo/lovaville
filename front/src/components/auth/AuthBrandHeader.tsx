'use client';

interface AuthBrandHeaderProps {
  activeTab: string;
}

export function AuthBrandHeader({ activeTab }: AuthBrandHeaderProps) {
  return (
    <div className="pt-safe-top px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-sm sm:max-w-md">
        <div className="text-center">
          {/* Brand icon */}
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <div className="w-8 h-8 rounded-full bg-primary"></div>
          </div>

          {/* Main title */}
          <h1 className="text-2xl font-bold text-foreground tracking-tight sm:text-3xl">
            Welcome to Lovaville
          </h1>

          {/* Dynamic subtitle based on active tab */}
          <p className="mt-2 text-sm text-muted-foreground sm:text-base">
            {activeTab === 'login'
              ? 'Sign in to continue your journey'
              : 'Join our community of travelers'
            }
          </p>
        </div>
      </div>
    </div>
  );
}
