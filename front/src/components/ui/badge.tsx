import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary';
  className?: string;
}

const badgeVariants = {
  default: 'bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 text-white',
  destructive: 'bg-error text-error-foreground',
  outline: 'border border-purple-200 dark:border-purple-800/50 text-purple-700 dark:text-purple-300',
  secondary: 'bg-purple-100 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300',
};

export function Badge({ children, variant = 'default', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        badgeVariants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}

export default Badge;
