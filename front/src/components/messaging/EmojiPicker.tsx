'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { SearchIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';

// Emoji categories with popular emojis
const EMOJI_CATEGORIES = {
  recent: {
    label: '🕐',
    name: 'Recently Used',
    emojis: ['😀', '😂', '❤️', '👍', '👎', '😍', '😭', '😊']
  },
  smileys: {
    label: '😀',
    name: 'Smileys & People',
    emojis: [
      '😀', '😃', '😄', '😁', '😆', '😅', '🤣', '😂', '🙂', '🙃', '😉', '😊',
      '😇', '🥰', '😍', '🤩', '😘', '😗', '😚', '😙', '😋', '😛', '😜', '🤪',
      '😝', '🤑', '🤗', '🤭', '🤫', '🤔', '🤐', '🤨', '😐', '😑', '😶', '😏',
      '😒', '🙄', '😬', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕',
      '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '🤯', '🤠', '🥳', '😎', '🤓',
      '🧐', '😕', '😟', '🙁', '😮', '😯', '😲', '😳', '🥺', '😦', '😧', '😨',
      '😰', '😥', '😢', '😭', '😱', '😖', '😣', '😞', '😓', '😩', '😫', '🥱',
      '😤', '😡', '😠', '🤬', '😈', '👿', '💀', '☠️', '💩', '🤡', '👹', '👺'
    ]
  },
  nature: {
    label: '🌿',
    name: 'Animals & Nature',
    emojis: [
      '🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮',
      '🐷', '🐽', '🐸', '🐵', '🙈', '🙉', '🙊', '🐒', '🐔', '🐧', '🐦', '🐤',
      '🐣', '🐥', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛',
      '🦋', '🐌', '🐞', '🐜', '🦟', '🦗', '🕷️', '🕸️', '🦂', '🐢', '🐍', '🦎',
      '🦖', '🦕', '🐙', '🦑', '🦐', '🦞', '🦀', '🐡', '🐠', '🐟', '🐬', '🐳',
      '🐋', '🦈', '🐊', '🐅', '🐆', '🦓', '🦍', '🦧', '🐘', '🦛', '🦏', '🐪',
      '🐫', '🦒', '🦘', '🐃', '🐂', '🐄', '🐎', '🐖', '🐏', '🐑', '🦙', '🐐',
      '🦌', '🐕', '🐩', '🦮', '🐕‍🦺', '🐈', '🐈‍⬛', '🐓', '🦃', '🦚', '🦜'
    ]
  },
  food: {
    label: '🍎',
    name: 'Food & Drink',
    emojis: [
      '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍈', '🍒', '🍑',
      '🥭', '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🥒', '🌶️', '🫑',
      '🌽', '🥕', '🫒', '🧄', '🧅', '🥔', '🍠', '🥐', '🥯', '🍞', '🥖', '🥨',
      '🧀', '🥚', '🍳', '🧈', '🥞', '🧇', '🥓', '🥩', '🍗', '🍖', '🦴', '🌭',
      '🍔', '🍟', '🍕', '🫓', '🥪', '🥙', '🧆', '🌮', '🌯', '🫔', '🥗', '🥘',
      '🫕', '🥫', '🍝', '🍜', '🍲', '🍛', '🍣', '🍱', '🥟', '🦪', '🍤', '🍙',
      '🍚', '🍘', '🍥', '🥠', '🥮', '🍢', '🍡', '🍧', '🍨', '🍦', '🥧', '🧁',
      '🍰', '🎂', '🍮', '🍭', '🍬', '🍫', '🍿', '🍩', '🍪', '🌰', '🥜', '🍯'
    ]
  },
  activities: {
    label: '⚽',
    name: 'Activities',
    emojis: [
      '⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎱', '🪀', '🏓',
      '🏸', '🏒', '🏑', '🥍', '🏏', '🪃', '🥅', '⛳', '🪁', '🏹', '🎣', '🤿',
      '🥊', '🥋', '🎽', '🛹', '🛷', '⛸️', '🥌', '🎿', '⛷️', '🏂', '🪂', '🏋️‍♀️',
      '🏋️', '🏋️‍♂️', '🤸‍♀️', '🤸', '🤸‍♂️', '⛹️‍♀️', '⛹️', '⛹️‍♂️', '🤺', '🤾‍♀️',
      '🤾', '🤾‍♂️', '🏌️‍♀️', '🏌️', '🏌️‍♂️', '🧘‍♀️', '🧘', '🧘‍♂️', '🏄‍♀️', '🏄',
      '🏄‍♂️', '🏊‍♀️', '🏊', '🏊‍♂️', '🤽‍♀️', '🤽', '🤽‍♂️', '🚣‍♀️', '🚣', '🚣‍♂️',
      '🧗‍♀️', '🧗', '🧗‍♂️', '🚵‍♀️', '🚵', '🚵‍♂️', '🚴‍♀️', '🚴', '🚴‍♂️', '🏆',
      '🥇', '🥈', '🥉', '🏅', '🎖️', '🏵️', '🎗️', '🎫', '🎟️', '🎪', '🤹‍♀️'
    ]
  },
  objects: {
    label: '💡',
    name: 'Objects',
    emojis: [
      '⌚', '📱', '📲', '💻', '⌨️', '🖥️', '🖨️', '🖱️', '🖲️', '🕹️', '🗜️', '💽',
      '💾', '💿', '📀', '📼', '📷', '📸', '📹', '🎥', '📽️', '🎞️', '📞', '☎️',
      '📟', '📠', '📺', '📻', '🎙️', '🎚️', '🎛️', '🧭', '⏱️', '⏲️', '⏰', '🕰️',
      '⌛', '⏳', '📡', '🔋', '🔌', '💡', '🔦', '🕯️', '🪔', '🧯', '🛢️', '💸',
      '💵', '💴', '💶', '💷', '🪙', '💰', '💳', '💎', '⚖️', '🪜', '🧰', '🔧',
      '🔨', '⚒️', '🛠️', '⛏️', '🔩', '⚙️', '🪚', '🔫', '🧲', '💣', '🧨', '🪓',
      '🔪', '🗡️', '⚔️', '🛡️', '🚬', '⚰️', '🪦', '⚱️', '🏺', '🔮', '📿', '🧿',
      '💈', '⚗️', '🔭', '🔬', '🕳️', '🩹', '🩺', '💊', '💉', '🩸', '🧬', '🦠'
    ]
  },
  symbols: {
    label: '❤️',
    name: 'Symbols',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🤎', '🖤', '🤍', '💔', '❣️', '💕',
      '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️',
      '✡️', '🔯', '🕎', '☯️', '☦️', '🛐', '⛎', '♈', '♉', '♊', '♋', '♌',
      '♍', '♎', '♏', '♐', '♑', '♒', '♓', '🆔', '⚛️', '🉑', '☢️', '☣️',
      '📴', '📳', '🈶', '🈚', '🈸', '🈺', '🈷️', '✴️', '🆚', '💮', '🉐', '㊙️',
      '㊗️', '🈴', '🈵', '🈹', '🈲', '🅰️', '🅱️', '🆎', '🆑', '🅾️', '🆘', '❌',
      '⭕', '🛑', '⛔', '📛', '🚫', '💯', '💢', '♨️', '🚷', '🚯', '🚳', '🚱',
      '🔞', '📵', '🚭', '❗', '❕', '❓', '❔', '‼️', '⁉️', '🔅', '🔆', '〽️'
    ]
  },
  flags: {
    label: '🏁',
    name: 'Flags',
    emojis: [
      '🏁', '🚩', '🎌', '🏴', '🏳️', '🏳️‍🌈', '🏳️‍⚧️', '🏴‍☠️', '🇦🇫', '🇦🇽',
      '🇦🇱', '🇩🇿', '🇦🇸', '🇦🇩', '🇦🇴', '🇦🇮', '🇦🇶', '🇦🇬', '🇦🇷', '🇦🇲',
      '🇦🇼', '🇦🇺', '🇦🇹', '🇦🇿', '🇧🇸', '🇧🇭', '🇧🇩', '🇧🇧', '🇧🇾', '🇧🇪',
      '🇧🇿', '🇧🇯', '🇧🇲', '🇧🇹', '🇧🇴', '🇧🇦', '🇧🇼', '🇧🇷', '🇮🇴', '🇻🇬',
      '🇧🇳', '🇧🇬', '🇧🇫', '🇧🇮', '🇰🇭', '🇨🇲', '🇨🇦', '🇮🇨', '🇨🇻', '🇧🇶',
      '🇰🇾', '🇨🇫', '🇹🇩', '🇨🇱', '🇨🇳', '🇨🇽', '🇨🇨', '🇨🇴', '🇰🇲', '🇨🇬',
      '🇨🇩', '🇨🇰', '🇨🇷', '🇨🇮', '🇭🇷', '🇨🇺', '🇨🇼', '🇨🇾', '🇨🇿', '🇩🇰',
      '🇩🇯', '🇩🇲', '🇩🇴', '🇪🇨', '🇪🇬', '🇸🇻', '🇬🇶', '🇪🇷', '🇪🇪', '🇪🇹'
    ]
  }
};

interface EmojiPickerProps {
  onEmojiSelect: (emoji: string) => void;
  children: React.ReactNode;
  className?: string;
}

export const EmojiPicker = memo(function EmojiPicker({ onEmojiSelect, children, className }: EmojiPickerProps) {
  const t = useTranslations('messaging');
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentEmojis, setRecentEmojis] = useState<string[]>(() => {
    // Load recent emojis from localStorage
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('recentEmojis');
      return stored ? JSON.parse(stored) : EMOJI_CATEGORIES.recent.emojis;
    }
    return EMOJI_CATEGORIES.recent.emojis;
  });

  // Filter emojis based on search query
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) {
      return { ...EMOJI_CATEGORIES, recent: { ...EMOJI_CATEGORIES.recent, emojis: recentEmojis } };
    }

    const query = searchQuery.toLowerCase();
    const filtered: Record<string, typeof EMOJI_CATEGORIES[keyof typeof EMOJI_CATEGORIES]> = {};

    Object.entries(EMOJI_CATEGORIES).forEach(([key, category]) => {
      if (key === 'recent') {
        const filteredRecent = recentEmojis.filter(emoji =>
          emoji.includes(query) || category.name.toLowerCase().includes(query)
        );
        if (filteredRecent.length > 0) {
          filtered[key] = {
            ...category,
            emojis: filteredRecent
          };
        }
      } else {
        const filteredEmojis = category.emojis.filter(emoji =>
          emoji.includes(query) || category.name.toLowerCase().includes(query)
        );
        if (filteredEmojis.length > 0) {
          filtered[key] = {
            ...category,
            emojis: filteredEmojis
          };
        }
      }
    });

    return filtered;
  }, [searchQuery, recentEmojis]);

  const handleEmojiSelect = useCallback((emoji: string) => {
    // Add to recent emojis
    const newRecent = [emoji, ...recentEmojis.filter(e => e !== emoji)].slice(0, 8);
    setRecentEmojis(newRecent);

    // Save to localStorage
    if (typeof window !== 'undefined') {
      localStorage.setItem('recentEmojis', JSON.stringify(newRecent));
    }

    onEmojiSelect(emoji);
    // Don't close the picker - allow multiple selections
  }, [onEmojiSelect, recentEmojis]);

  // Track if we're explicitly closing (via close button or escape)
  const [isExplicitClose, setIsExplicitClose] = useState(false);

  // Handle popover open change - prevent automatic closing
  const handleOpenChange = useCallback((newOpen: boolean) => {
    // If trying to close and it's not an explicit close, ignore it
    if (!newOpen && !isExplicitClose) {
      return;
    }

    setOpen(newOpen);

    // Reset explicit close flag
    if (!newOpen) {
      setIsExplicitClose(false);
    }
  }, [isExplicitClose]);

  // Handle keyboard events
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) {
        setIsExplicitClose(true);
        setOpen(false);
      }
    };

    if (open) {
      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }
  }, [open]);

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal={false}>
      <PopoverTrigger asChild>
        {children}
      </PopoverTrigger>
      <PopoverContent
        className={cn(
          'w-72 sm:w-80 md:w-96 p-0 bg-background/95 backdrop-blur-sm border-border/50',
          'max-w-[calc(100vw-2rem)]', // Prevent overflow on mobile
          className
        )}
        align="end"
        side="top"
        sideOffset={8}
        avoidCollisions={true}
        collisionPadding={16}
        onInteractOutside={(e) => {
          // Prevent closing when clicking anywhere inside the emoji picker
          const target = e.target as Element;
          if (target && (
            target.closest('[data-emoji-picker]') ||
            target.closest('[data-radix-popper-content-wrapper]')
          )) {
            e.preventDefault();
            return;
          }
          // Allow closing when clicking outside
          setIsExplicitClose(true);
        }}
        onPointerDownOutside={(e) => {
          // Also prevent pointer down events from closing the picker
          const target = e.target as Element;
          if (target && (
            target.closest('[data-emoji-picker]') ||
            target.closest('[data-radix-popper-content-wrapper]')
          )) {
            e.preventDefault();
            return;
          }
          // Allow closing when clicking outside
          setIsExplicitClose(true);
        }}
        onFocusOutside={(e) => {
          // Prevent focus-related closing
          const target = e.target as Element;
          if (target && (
            target.closest('[data-emoji-picker]') ||
            target.closest('[data-radix-popper-content-wrapper]')
          )) {
            e.preventDefault();
            return;
          }
          // Allow closing when focus moves outside
          setIsExplicitClose(true);
        }}
      >
        <div className="flex flex-col h-96 max-h-96" data-emoji-picker>
          {/* Header with Search and Close */}
          <div className="flex-shrink-0 p-3 border-b border-border/50">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={t('emoji.search')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 h-9 bg-muted/50 border-muted-foreground/20 focus:border-primary/50"
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsExplicitClose(true);
                  setOpen(false);
                }}
                className="h-9 w-9 p-0 text-muted-foreground hover:text-foreground"
              >
                <XIcon className="h-4 w-4" />
                <span className="sr-only">{t('emoji.close')}</span>
              </Button>
            </div>
          </div>

          {/* Emoji Categories */}
          <Tabs defaultValue="recent" className="flex-1 flex flex-col min-h-0">
            <TabsList className="flex-shrink-0 grid grid-cols-7 gap-1 p-2 h-auto bg-transparent">
              {Object.entries(filteredCategories).map(([key, category]) => (
                <TabsTrigger
                  key={key}
                  value={key}
                  className="h-8 w-8 p-0 text-lg data-[state=active]:bg-primary/10 data-[state=active]:text-primary"
                  title={category.name}
                >
                  {category.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <div className="flex-1 min-h-0 overflow-hidden">
              {Object.entries(filteredCategories).map(([key, category]) => (
                <TabsContent key={key} value={key} className="h-full m-0 data-[state=inactive]:hidden">
                  <ScrollArea className="h-full">
                    <div className="p-3">
                      <div className="grid grid-cols-6 sm:grid-cols-8 gap-1">
                        {category.emojis.map((emoji, index) => (
                          <Button
                            key={`${emoji}-${index}`}
                            variant="ghost"
                            size="sm"
                            type="button"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleEmojiSelect(emoji);
                            }}
                            onPointerDown={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                            }}
                            className="h-8 w-8 p-0 text-lg hover:bg-muted/50 active:scale-95 transition-all duration-150"
                          >
                            {emoji}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </ScrollArea>
                </TabsContent>
              ))}
            </div>
          </Tabs>
        </div>
      </PopoverContent>
    </Popover>
  );
});
