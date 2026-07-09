import type { Metadata } from 'next';

import { RequireAuth } from '@/guards/RouteGuard';

export const metadata: Metadata = {
  title: 'Lovaville',
  description: 'Connect, share, and explore with the Lovaville community',
};

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      {children}
    </RequireAuth>
  );
}
