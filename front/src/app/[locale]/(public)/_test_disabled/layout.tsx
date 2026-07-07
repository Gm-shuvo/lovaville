import type { Metadata } from 'next';

import { RequireAuth } from '@/guards/RouteGuard';
import { SocketProvider } from '@/providers/SocketProvider';

export const metadata: Metadata = {
  title: 'Lovaville',
  description: 'Connect, share, and explore with the Lovaville community',
};

export default function TestLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RequireAuth>
      <SocketProvider showNotifications={false}>
        <main className='flex-1 overflow-auto p-4 md:p-6'>{children}</main>
      </SocketProvider>
    </RequireAuth>
  );
}
