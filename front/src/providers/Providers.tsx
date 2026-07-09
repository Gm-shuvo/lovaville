'use client';

import { ThemeProvider } from 'next-themes';
import { ReactNode } from 'react';
import { QueryProvider } from './QueryProvider';
import { AnalyticsProvider } from './AnalyticsProvider';

interface ProvidersProps {
  children: ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <QueryProvider>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange={false}
      >
        <AnalyticsProvider />
        {children}
      </ThemeProvider>
    </QueryProvider>
  );
}
