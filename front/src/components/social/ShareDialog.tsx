'use client';

import { Button } from '@/components/ui/button';
import { DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { useQuotePost } from '@/hooks/api/useSocialApi';
import type { PostResponseDto } from '@app/common/client';
import { Quote, Repeat2, Share } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

interface ShareDialogProps {
  post: PostResponseDto;
  onShare: () => void;
}

export function ShareDialog({ post, onShare }: ShareDialogProps) {
  const t = useTranslations('shareDialog');
  const [quoteContent, setQuoteContent] = useState('');
  const [showQuoteInput, setShowQuoteInput] = useState(false);

  const quotePost = useQuotePost();

  const handleReshare = () => {
    onShare();
  };

  const handleQuote = async () => {
    if (!quoteContent.trim()) return;

    try {
      await quotePost.mutateAsync({
        postId: post.id,
        originalPostId: post.id,
        content: quoteContent.trim(),
      });
      setQuoteContent('');
      setShowQuoteInput(false);
    } catch {
      // Error handled by mutation
    }
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}/posts/${post.id}`;
    navigator.clipboard.writeText(url);
    // Could add a toast notification here
  };

  return (
    <div className="space-y-4">
      <DialogHeader>
        <DialogTitle>{t('title')}</DialogTitle>
      </DialogHeader>

      <div className="space-y-3">
        {/* Reshare Option */}
        <Button
          variant="outline"
          onClick={handleReshare}
          className="w-full justify-start h-auto p-4"
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-success/20 rounded-full">
              <Repeat2 className="h-4 w-4 text-success" />
            </div>
            <div className="text-left">
              <div className="font-medium">{t('reshare.title')}</div>
              <div className="text-sm text-muted-foreground">
                {t('reshare.description')}
              </div>
            </div>
          </div>
        </Button>

        {/* Quote Option */}
        <Button
          variant="outline"
          onClick={() => setShowQuoteInput(!showQuoteInput)}
          className="w-full justify-start h-auto p-4"
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-info/20 rounded-full">
              <Quote className="h-4 w-4 text-info" />
            </div>
            <div className="text-left">
              <div className="font-medium">{t('quote.title')}</div>
              <div className="text-sm text-muted-foreground">
                {t('quote.description')}
              </div>
            </div>
          </div>
        </Button>

        {/* Quote Input */}
        {showQuoteInput && (
          <div className="space-y-3 p-4 border border-border/50 rounded-lg bg-muted/30">
            <Textarea
              placeholder={t('quote.placeholder')}
              value={quoteContent}
              onChange={(e) => setQuoteContent(e.target.value)}
              maxLength={5000}
              rows={3}
              className="resize-none max-h-80 w-full overflow-y-auto"
            />
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">
                {t('quote.characterCount', { count: quoteContent.length })}
              </span>
              <div className="space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setShowQuoteInput(false);
                    setQuoteContent('');
                  }}
                >
                  {t('cancel')}
                </Button>
                <Button
                  size="sm"
                  onClick={handleQuote}
                  disabled={!quoteContent.trim() || quotePost.isPending}
                >
                  {quotePost.isPending ? t('quote.posting') : t('quote.button')}
                </Button>
              </div>
            </div>
          </div>
        )}

        <Separator />

        {/* Copy Link Option */}
        <Button
          variant="outline"
          onClick={handleCopyLink}
          className="w-full justify-start h-auto p-4"
        >
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-muted/50 rounded-full">
              <Share className="h-4 w-4 text-muted-foreground" />
            </div>
            <div className="text-left">
              <div className="font-medium">{t('copyLink.title')}</div>
              <div className="text-sm text-muted-foreground">
                {t('copyLink.description')}
              </div>
            </div>
          </div>
        </Button>
      </div>
    </div>
  );
}
