'use client';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
type ReactionType = 'LIKE' | 'LOVE' | 'HAHA' | 'WOW' | 'SAD' | 'ANGRY';

interface ReactionPickerProps {
  onReaction: (reactionType: ReactionType) => void;
  className?: string;
}

const REACTIONS = [
  { type: 'LIKE' as ReactionType, emoji: '👍', label: 'Like' },
  { type: 'LOVE' as ReactionType, emoji: '❤️', label: 'Love' },
  { type: 'HAHA' as ReactionType, emoji: '😂', label: 'Haha' },
  { type: 'WOW' as ReactionType, emoji: '😮', label: 'Wow' },
  { type: 'SAD' as ReactionType, emoji: '😢', label: 'Sad' },
  { type: 'ANGRY' as ReactionType, emoji: '😠', label: 'Angry' },
];

export function ReactionPicker({ onReaction, className = '' }: ReactionPickerProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-center space-x-1 max-w-full',
        'bg-gradient-to-r from-background/95 to-card/95 backdrop-blur-md',
        'border border-border/50 rounded-full',
        'px-3 py-2 shadow-xl',
        'animate-in fade-in-0 zoom-in-95 slide-in-from-bottom-2 duration-200',
        className
      )}
    >
      {REACTIONS.map((reaction, index) => (
        <Button
          key={reaction.type}
          variant="ghost"
          size="sm"
          onClick={() => onReaction(reaction.type)}
          className={cn(
            'h-10 w-10 sm:h-12 sm:w-12 p-0 rounded-full flex-shrink-0',
            'active:scale-125 transition-all duration-200 touch-manipulation',
            'bg-transparent hover:bg-muted/50 hover:scale-110',
            'focus:ring-2 focus:ring-primary/20'
          )}
          title={reaction.label}
          style={{
            animationDelay: `${index * 30}ms`
          }}
        >
          <span className="text-2xl sm:text-3xl transition-all duration-200 select-none">
            {reaction.emoji}
          </span>
        </Button>
      ))}
    </div>
  );
}
