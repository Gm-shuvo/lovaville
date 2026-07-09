import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { BadgeCheck, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

interface VerifiedBadgeProps {
  verified: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showTooltip?: boolean;
}

export function VerifiedBadge({
  verified,
  size = 'md',
  className,
  showTooltip = true,
}: VerifiedBadgeProps) {
  const t = useTranslations('profile.verification');

  const sizeClasses = {
    sm: 'h-3.5 w-3.5',
    md: 'h-4 w-4',
    lg: 'h-5 w-5',
  };

  const badge = verified ? (
    <BadgeCheck
      className={cn(
        sizeClasses[size],
        'text-blue-500 fill-blue-500/20 flex-shrink-0',
        className,
      )}
      aria-label={t('verifiedTooltip')}
    />
  ) : (
    <ShieldAlert
      className={cn(
        sizeClasses[size],
        'text-gray-400 fill-gray-400/20 flex-shrink-0',
        className,
      )}
      aria-label={t('unverifiedTooltip')}
    />
  );

  if (!showTooltip) {
    return badge;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="inline-flex items-center">{badge}</span>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-sm">
            {verified ? t('verifiedTooltip') : t('unverifiedTooltip')}
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
