'use client';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { AlertTriangle, CheckCircle, Clock, Loader2, XCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

type ModerationStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
type ModerationDecision = 'PENDING' | 'APPROVED' | 'REJECTED' | 'FLAGGED';

interface ModerationStatusProps {
  status: ModerationStatus;
  decision?: ModerationDecision;
  explanation?: string;
  className?: string;
  showText?: boolean;
}

export function ModerationStatus({
  status,
  decision,
  explanation,
  className = '',
  showText = true,
}: ModerationStatusProps) {
  const t = useTranslations('social.moderation');

  // Don't show anything if content is approved
  if (decision === 'APPROVED') {
    return null;
  }

  // Also hide if completed without explicit decision (legacy behavior)
  if (status === 'COMPLETED' && !decision) {
    return null;
  }

  const getStatusConfig = () => {
    // Handle PENDING decision regardless of status
    if (decision === 'PENDING') {
      return {
        icon: Clock,
        text: t('pending'),
        bgColor: 'bg-amber-50 dark:bg-amber-950/20',
        iconColor: 'text-amber-600 dark:text-amber-500',
        borderColor: 'border-amber-200 dark:border-amber-800',
        tooltip: t('pendingTooltip'),
      };
    }

    switch (status) {
      case 'PENDING':
        return {
          icon: Clock,
          text: t('pending'),
          bgColor: 'bg-gray-50 dark:bg-gray-900/20',
          iconColor: 'text-gray-500 dark:text-gray-400',
          borderColor: 'border-gray-200 dark:border-gray-800',
          tooltip: t('pendingTooltip'),
        };
      case 'PROCESSING':
        return {
          icon: Loader2,
          text: t('underReview'),
          bgColor: 'bg-blue-50 dark:bg-blue-950/20',
          iconColor: 'text-blue-600 dark:text-blue-500',
          borderColor: 'border-blue-200 dark:border-blue-800',
          animate: true,
          tooltip: t('reviewingTooltip'),
        };
      case 'COMPLETED':
        if (decision === 'REJECTED') {
          return {
            icon: XCircle,
            text: t('rejected'),
            bgColor: 'bg-red-50 dark:bg-red-950/20',
            iconColor: 'text-red-600 dark:text-red-500',
            borderColor: 'border-red-200 dark:border-red-800',
            tooltip: t('rejectedTooltip'),
          };
        } else if (decision === 'FLAGGED') {
          return {
            icon: AlertTriangle,
            text: t('flagged'),
            bgColor: 'bg-yellow-50 dark:bg-yellow-950/20',
            iconColor: 'text-yellow-600 dark:text-yellow-500',
            borderColor: 'border-yellow-200 dark:border-yellow-800',
            tooltip: t('flaggedTooltip'),
          };
        }
        return {
          icon: CheckCircle,
          text: t('approved'),
          bgColor: 'bg-green-50 dark:bg-green-950/20',
          iconColor: 'text-green-600 dark:text-green-500',
          borderColor: 'border-green-200 dark:border-green-800',
          tooltip: t('approvedTooltip'),
        };
      case 'FAILED':
        return {
          icon: XCircle,
          text: t('failed'),
          bgColor: 'bg-red-50 dark:bg-red-950/20',
          iconColor: 'text-red-600 dark:text-red-500',
          borderColor: 'border-red-200 dark:border-red-800',
          tooltip: t('failedTooltip'),
        };
      default:
        return {
          icon: Clock,
          text: t('unknown'),
          bgColor: 'bg-gray-50 dark:bg-gray-900/20',
          iconColor: 'text-gray-500 dark:text-gray-400',
          borderColor: 'border-gray-200 dark:border-gray-800',
          tooltip: t('unknownTooltip'),
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div
          className={cn(
            'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border cursor-help transition-all',
            config.bgColor,
            config.borderColor,
            className
          )}
        >
          <Icon
            className={cn(
              'h-3 w-3 flex-shrink-0',
              config.iconColor,
              config.animate && 'animate-spin'
            )}
          />
          {showText && (
            <span className={cn('text-[11px] font-medium', config.iconColor)}>
              {config.text}
            </span>
          )}
        </div>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-xs">
        <p className="text-xs text-foreground">{config.tooltip}</p>
        {explanation && explanation !== config.tooltip && explanation !== 'Content pending manual admin review' && (
          <p className="text-xs text-foreground/70 mt-1.5 italic border-t border-border/50 pt-1.5">
            {explanation}
          </p>
        )}
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Hook to get moderation status from post/comment data
 */
export function useModerationStatus(content: {
  moderationStatus?: string;
  moderationDecision?: string;
  moderationExplanation?: string;
}) {
  return {
    status: (content.moderationStatus as ModerationStatus) || 'PENDING',
    decision: content.moderationDecision as ModerationDecision,
    explanation: content.moderationExplanation,
  };
}
