'use client';

import { usePathname } from 'next/navigation';
import { PropsWithChildren } from 'react';

export function MainContent({ children }: PropsWithChildren) {
  const pathname = usePathname();
  // Match /messages with any locale prefix (e.g., /en/messages, /fr/messages)
  const isMessagesPage = pathname?.includes('/messages');

  return (
    <main
      className={`flex-1 min-h-0 ${
        isMessagesPage
          ? 'p-0 overflow-hidden'
          : 'p-4 md:p-6 overflow-auto'
      }`}
    >
      {children}
    </main>
  );
}
