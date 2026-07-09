"use client"

import { cn } from '@/lib/utils';
import { Loader2, RefreshCw } from 'lucide-react';
import React from 'react';
import { useTranslations } from 'next-intl';

// Loading variants
export type LoadingVariant =
  | 'spinner'
  | 'dots'
  | 'pulse'
  | 'bars'
  | 'minimal';

// Loading sizes
export type LoadingSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

// Loading component props
export interface LoadingProps {
  /**
   * Loading variant to display
   * @default 'spinner'
   */
  variant?: LoadingVariant;

  /**
   * Size of the loading indicator
   * @default 'md'
   */
  size?: LoadingSize;

  /**
   * Loading message to display
   */
  message?: string;

  /**
   * Submessage or description
   */
  description?: string;

  /**
   * Whether to show as fullscreen overlay
   * @default false
   */
  fullscreen?: boolean;

  /**
   * Custom className for styling
   */
  className?: string;

  /**
   * Animation speed
   * @default 'normal'
   */
  speed?: 'slow' | 'normal' | 'fast';

  /**
   * Accessibility label
   */
  'aria-label'?: string;
}

// Size configurations using consistent sizing
const sizeConfig = {
  xs: {
    icon: 'w-4 h-4',
    text: 'text-xs',
    spacing: 'space-y-1',
    dots: 'w-1 h-1',
    bars: 'w-0.5 h-3'
  },
  sm: {
    icon: 'w-5 h-5',
    text: 'text-sm',
    spacing: 'space-y-2',
    dots: 'w-1.5 h-1.5',
    bars: 'w-1 h-4'
  },
  md: {
    icon: 'w-6 h-6',
    text: 'text-base',
    spacing: 'space-y-3',
    dots: 'w-2 h-2',
    bars: 'w-1.5 h-6'
  },
  lg: {
    icon: 'w-8 h-8',
    text: 'text-lg',
    spacing: 'space-y-4',
    dots: 'w-3 h-3',
    bars: 'w-2 h-8'
  },
  xl: {
    icon: 'w-12 h-12',
    text: 'text-xl',
    spacing: 'space-y-5',
    dots: 'w-4 h-4',
    bars: 'w-3 h-12'
  }
};

// Animation speed configurations
const speedConfig = {
  slow: '[animation-duration:2s]',
  normal: '[animation-duration:1s]',
  fast: '[animation-duration:0.5s]'
};

// Loading variants using design system colors
const LoadingSpinner: React.FC<{ size: LoadingSize; speed: string }> = ({ size, speed }) => (
  <Loader2 className={cn(sizeConfig[size].icon, 'text-primary animate-spin', speed)} />
);

const LoadingDots: React.FC<{ size: LoadingSize }> = ({ size }) => (
  <div className="flex space-x-1">
    <div
      className={cn(
        sizeConfig[size].dots,
        'rounded-full bg-primary animate-bounce'
      )}
      style={{ animationDelay: '0ms' }}
    />
    <div
      className={cn(
        sizeConfig[size].dots,
        'rounded-full bg-primary animate-bounce'
      )}
      style={{ animationDelay: '150ms' }}
    />
    <div
      className={cn(
        sizeConfig[size].dots,
        'rounded-full bg-primary animate-bounce'
      )}
      style={{ animationDelay: '300ms' }}
    />
    </div>
  );

const LoadingPulse: React.FC<{ size: LoadingSize }> = ({ size }) => (
  <div className={cn(sizeConfig[size].icon, 'rounded-full bg-primary/20 animate-pulse')} />
);

const LoadingBars: React.FC<{ size: LoadingSize }> = ({ size }) => (
    <div className="flex items-end space-x-1">
    {[0, 150, 300, 450].map((delay, index) => (
      <div
        key={index}
        className={cn(
          sizeConfig[size].bars,
          'bg-primary animate-pulse rounded-sm'
        )}
        style={{ animationDelay: `${delay}ms` }}
      />
    ))}
  </div>
);

const LoadingMinimal: React.FC<{ size: LoadingSize; speed: string }> = ({ size, speed }) => (
  <RefreshCw className={cn(sizeConfig[size].icon, 'text-muted-foreground animate-spin', speed)} />
);

/**
 * Beautiful, clean loading component using Lovaville design system
 * Supports both light and dark themes automatically
 */
export const Loading: React.FC<LoadingProps> = ({
  variant = 'spinner',
  size = 'md',
  message,
  description,
  fullscreen = false,
  className,
  speed = 'normal',
  'aria-label': ariaLabel,
}) => {
  const t = useTranslations('ui.loading')
  const sizes = sizeConfig[size];
  const animationSpeed = speedConfig[speed];
  const defaultAriaLabel = ariaLabel || t('label');

  // Render the appropriate loading variant
  const renderLoadingVariant = () => {
    switch (variant) {
      case 'dots':
        return <LoadingDots size={size} />;
      case 'pulse':
        return <LoadingPulse size={size} />;
      case 'bars':
        return <LoadingBars size={size} />;
      case 'minimal':
        return <LoadingMinimal size={size} speed={animationSpeed} />;
      case 'spinner':
      default:
        return <LoadingSpinner size={size} speed={animationSpeed} />;
    }
  };

  const loadingContent = (
    <div
      className={cn(
        'flex flex-col items-center justify-center',
        sizes.spacing,
        !fullscreen && 'py-6',
        className
      )}
      role="status"
      aria-label={defaultAriaLabel}
    >
      {/* Loading indicator */}
      <div className="flex items-center justify-center">
        {renderLoadingVariant()}
      </div>

      {/* Loading message */}
      {message && (
        <div className={cn(
          'font-medium text-center text-foreground',
          sizes.text
        )}>
          {message}
        </div>
      )}

      {/* Loading description */}
      {description && (
        <div className={cn(
          'text-center max-w-sm text-muted-foreground',
          sizes.text === 'text-xl' ? 'text-base' :
          sizes.text === 'text-lg' ? 'text-sm' : 'text-xs'
        )}>
          {description}
        </div>
      )}

      {/* Screen reader text */}
      <span className="sr-only">{t('pleaseWait')}</span>
    </div>
  );

  // Render fullscreen version with beautiful overlay
  if (fullscreen) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm"
        aria-modal="true"
        role="dialog"
        aria-labelledby="loading-title"
      >
        {/* Beautiful gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-primary/5" />

        {/* Loading content with glass morphism effect */}
        <div className="relative z-10 bg-card/90 backdrop-blur-md rounded-2xl shadow-lg border border-border/50 px-8 py-6 mx-4 max-w-sm w-full">
          {loadingContent}
        </div>
      </div>
    );
  }

  // Render inline version
  return loadingContent;
};

// Convenience components for common use cases
export const PageLoading: React.FC<Omit<LoadingProps, 'fullscreen'>> = (props) => (
  <Loading {...props} fullscreen size="lg" />
);

export const ButtonLoading: React.FC<Omit<LoadingProps, 'size' | 'fullscreen'>> = (props) => (
  <Loading {...props} size="sm" variant="spinner" />
);

export const CardLoading: React.FC<Omit<LoadingProps, 'fullscreen'>> = (props) => (
  <Loading {...props} size="md" className="py-8" />
);

export const InlineLoading: React.FC<Omit<LoadingProps, 'fullscreen'>> = (props) => (
  <Loading {...props} size="sm" variant="dots" />
);

// Default export
export default Loading;
