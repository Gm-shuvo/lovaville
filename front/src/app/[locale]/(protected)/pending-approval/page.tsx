import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PendingApprovalContent } from '@/components/pending-approval/PendingApprovalContent';
import { RequirePendingWithCompleteProfile } from '@/guards/StatusGuard';

/**
 * Pending Approval Page
 *
 * Server-side rendered page shown to users who have registered and completed their profile
 * but are waiting for admin approval. It includes:
 * - Status explanation
 * - Scheduler link for booking admin call
 * - Next steps information
 * - Contact information
 */

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('pendingApproval.metadata');

  return {
    title: t('title'),
    description: t('description'),
  };
}

const PendingApprovalPage = () => {
  return (
    <RequirePendingWithCompleteProfile>
      <PendingApprovalContent />
    </RequirePendingWithCompleteProfile>
  );
};

export default PendingApprovalPage;
