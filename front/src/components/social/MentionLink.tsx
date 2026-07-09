'use client';

import { cn } from '@/lib/utils';
import Link from 'next/link';

interface MentionLinkProps {
  userId: string;
  username: string;
  slug?: string; // User's slug for routing
  className?: string;
}

export function MentionLink({ username, slug, className = '' }: MentionLinkProps) {
  const profileUrl = `/profile/${slug}`;

  return (
    <Link
      href={profileUrl}
      className={cn(
        'text-primary hover:text-primary/80 font-bold transition-colors',
        'hover:underline focus:underline focus:outline-none',
        'bg-primary/10 px-1 py-0.5 rounded-sm',
        className
      )}
    >
      @{username}
    </Link>
  );
}
