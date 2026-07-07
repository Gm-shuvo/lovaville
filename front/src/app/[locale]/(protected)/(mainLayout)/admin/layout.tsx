'use client';

import { RequireAdmin } from "@/guards/RouteGuard";
import { ReactNode } from 'react';

/**
 * Admin Layout
 *
 * This layout wraps all admin pages and ensures only users with ADMIN role can access them.
 */
interface AdminLayoutProps {
  children: ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <RequireAdmin>
      <div className="min-h-screen bg-background">
        {children}
      </div>
    </RequireAdmin>
  );
}
