'use client';

import { cn } from '@/lib/utils';
import Link from 'next/link';

interface HashtagLinkProps {
  hashtag: string;
  className?: string;
}

export function HashtagLink({ hashtag, className = '' }: HashtagLinkProps) {
  const cleanHashtag = hashtag.startsWith('#') ? hashtag.slice(1) : hashtag;

  return (
    <Link
      href={`/explore/hashtag/${encodeURIComponent(cleanHashtag)}`}
      className={cn(
        'text-primary hover:text-primary/80 font-medium transition-colors',
        'hover:underline focus:underline focus:outline-none',
        className
      )}
    >
      #{cleanHashtag}
    </Link>
  );
}
