'use client';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { EditIcon, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useState } from 'react';

interface MessageEditDialogProps {
  messageId: string;
  currentContent: string;
  onSave: (messageId: string, newContent: string) => void;
  onCancel: () => void;
  isLoading?: boolean;
  className?: string;
}

/**
 * Custom message edit dialog component
 * Provides a polished inline editing experience
 */
export function MessageEditDialog({
  messageId,
  currentContent,
  onSave,
  onCancel,
  isLoading = false,
  className,
}: MessageEditDialogProps) {
  const t = useTranslations('messaging');
  const [content, setContent] = useState(currentContent);

  // Reset content when messageId changes
  useEffect(() => {
    setContent(currentContent);
  }, [currentContent, messageId]);

  const handleSave = useCallback(() => {
    const trimmedContent = content.trim();
    if (!trimmedContent || trimmedContent === currentContent.trim()) {
      onCancel(); // No changes made
      return;
    }

    onSave(messageId, trimmedContent);
  }, [content, currentContent, messageId, onSave, onCancel]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onCancel();
    }
  }, [handleSave, onCancel]);

  const hasChanges = content.trim() !== currentContent.trim();
  const canSave = content.trim() && hasChanges && !isLoading;

  return (
    <div className={cn(
      'border-t border-border/50 bg-gradient-to-r from-primary/5 to-primary/10 p-4',
      className
    )}>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <EditIcon className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-foreground">{t('editMessage.title')}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            disabled={isLoading}
            className="h-7 w-7 p-0 hover:bg-destructive/10 hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="space-y-2">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={t('editMessage.placeholder')}
            rows={2}
            className="min-h-[72px] max-h-40 resize-none overflow-y-auto text-sm bg-background/80 border-primary/20 focus:border-primary/40"
            autoFocus
            disabled={isLoading}
          />

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-muted-foreground">
              {t('editMessage.hint')}
            </span>
            <div className="flex gap-2 sm:justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={onCancel}
                disabled={isLoading}
                className="h-8 px-3 text-xs"
              >
                {t('actions.cancel')}
              </Button>
              <Button
                onClick={handleSave}
                disabled={!canSave}
                size="sm"
                className="h-8 px-3 text-xs"
              >
                {isLoading ? (
                  <div className="flex items-center gap-1">
                    <div className="h-3 w-3 border border-current border-t-transparent rounded-full animate-spin" />
                    {t('actions.saving')}
                  </div>
                ) : hasChanges ? (
                  t('actions.save')
                ) : (
                  t('actions.noChanges')
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
