'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { parseTextParts, TextPart } from '@/utils/textProcessing';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment, useMemo, useState } from 'react';
import { HashtagLink } from './HashtagLink';
import { MentionLink } from './MentionLink';

interface MentionData {
  userId: string;
  username: string; // The display name (slug converted to readable format)
  slug: string;     // The actual slug for parsing
  startIndex: number;
  endIndex: number;
}

interface RichTextProps {
  text: string;
  className?: string;
  mentionMap?: Map<string, { id: string; name: string }>;
  mentionData?: MentionData[];
  preserveWhitespace?: boolean;
  maxLength?: number; // Maximum characters to show before "See more"
  showSeeMore?: boolean; // Whether to show see more functionality
  seeMoreClassName?: string; // Custom styling for see more button
}

export function RichText({
  text,
  className = '',
  mentionMap,
  mentionData,
  preserveWhitespace = true,
  maxLength = 200,
  showSeeMore = true,
  seeMoreClassName = ''
}: RichTextProps) {
  const t = useTranslations('social.richText');
  const [isExpanded, setIsExpanded] = useState(false);
  // If we have mentionData, create a mentionMap from it
  const effectiveMentionMap = useMemo(() => {
    if (mentionData) {
      const map = new Map<string, { id: string; name: string }>();
      mentionData.forEach(mention => {
        // Map both the slug and the display name
        map.set(mention.slug, { id: mention.userId, name: mention.username });
        // Also map the username for backwards compatibility
        map.set(mention.username, { id: mention.userId, name: mention.username });
      });
      return map;
    }
    return mentionMap;
  }, [mentionData, mentionMap]);

  // Determine if text should be truncated
  const shouldTruncate = showSeeMore && text.length > maxLength;
  const displayText = shouldTruncate && !isExpanded
    ? text.slice(0, maxLength).trim() + '...'
    : text;

  const parts = parseTextParts(displayText, effectiveMentionMap);

  const renderTextParts = () => {
    return parts.map((part: TextPart, index: number) => {
      const key = `${part.type}-${index}`;

      switch (part.type) {
        case 'hashtag':
          return (
            <HashtagLink
              key={key}
              hashtag={part.content}
            />
          );

        case 'mention':
          if (part.userId) {
            return (
              <MentionLink
                key={key}
                userId={part.userId}
                username={part.username || part.content.slice(1)}
                slug={part.slug}
              />
            );
          }
          // If no user ID, render as styled mention but not clickable
          return (
            <span key={key} className="text-primary/70 font-medium bg-primary/10 px-1 py-0.5 rounded-sm">
              @{part.username || part.content.slice(1)}
            </span>
          );

        case 'text':
        default:
          return <Fragment key={key}>{part.content}</Fragment>;
      }
    });
  };

  return (
    <div className={cn('space-y-2', className)}>
      <span className={cn(preserveWhitespace && 'whitespace-pre-wrap')}>
        {renderTextParts()}
      </span>

      {shouldTruncate && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
          className={cn(
            'h-auto p-0 text-sm font-medium text-profile-accent hover:text-profile-accent/80 hover:bg-transparent transition-colors duration-200',
            seeMoreClassName
          )}
        >
          {isExpanded ? (
            <>
              <ChevronUp className="h-3 w-3 mr-1" />
              {t('seeLess')}
            </>
          ) : (
            <>
              <ChevronDown className="h-3 w-3 mr-1" />
              {t('seeMore')}
            </>
          )}
        </Button>
      )}
    </div>
  );
}
