'use client';

import { Check, X, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useApproveTag, useRejectTag } from '@/hooks/api/useSocialApi';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

interface TagApprovalBannerProps {
  postId: string;
  tagId: string;
  className?: string;
}

export function TagApprovalBanner({
  postId,
  tagId,
  className = '',
}: TagApprovalBannerProps) {
  const t = useTranslations('tagApprovalBanner');
  const approveTag = useApproveTag();
  const rejectTag = useRejectTag();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleApprove = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent post navigation
    console.log('🟢 Approve button clicked', { postId, tagId });
    setIsProcessing(true);
    try {
      await approveTag.mutateAsync({ postId, tagId });
      console.log('✅ Tag approved successfully');
    } catch (error) {
      console.error('❌ Error approving tag:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReject = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent post navigation
    console.log('🔴 Reject button clicked', { postId, tagId });
    setIsProcessing(true);
    try {
      await rejectTag.mutateAsync({ postId, tagId });
      console.log('✅ Tag rejected successfully');
    } catch (error) {
      console.error('❌ Error rejecting tag:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div
      data-no-nav
      className={`rounded-xl border-2 border-blue-500 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-800 p-4 ${className}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-500 text-white">
            <AlertCircle className="h-6 w-6" />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-gray-900 dark:text-white">
            {t('title')}
          </h3>
          <p className="mt-1 text-sm text-gray-700 dark:text-gray-300">
            {t('message')}
          </p>

          <div className="mt-4 flex flex-wrap gap-2 relative z-30">
            <Button
              onClick={handleApprove}
              disabled={isProcessing}
              className="bg-green-600 hover:bg-green-700 text-white relative z-30 cursor-pointer"
              size="sm"
              type="button"
            >
              <Check className="h-4 w-4 mr-1.5" />
              {t('approve')}
            </Button>

            <Button
              onClick={handleReject}
              disabled={isProcessing}
              variant="outline"
              className="border-red-500 text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-gray-800 relative z-30 cursor-pointer"
              size="sm"
              type="button"
            >
              <X className="h-4 w-4 mr-1.5" />
              {t('decline')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
