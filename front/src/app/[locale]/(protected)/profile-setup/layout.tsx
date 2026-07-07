import { RequireEmailVerified } from '@/guards/RequireEmailVerified';

export default function ProfileSetupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
      <main>{children}</main>
    // <RequireEmailVerified>
    // </RequireEmailVerified>
  );
}
