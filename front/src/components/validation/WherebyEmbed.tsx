'use client';

import { Button } from '@/components/ui/button';
import { useTranslations } from 'next-intl';
import { ReactNode } from 'react';

interface WherebyEmbedProps {
  roomUrl: string;
  onClose?: () => void;
  headerContent?: ReactNode;
}

export function WherebyEmbed({
  roomUrl,
  onClose,
  headerContent,
}: WherebyEmbedProps) {
  const t = useTranslations('validation.whereby');

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-br from-gray-900 via-purple-950 to-indigo-950">
      <div className="flex items-center justify-between border-b border-purple-500/20 bg-gradient-to-r from-purple-900/50 via-indigo-900/50 to-purple-900/50 px-6 py-4 backdrop-blur-xl shadow-lg shadow-purple-500/10">
        <div className="flex items-center gap-3">
          <div className="flex h-3 w-3 animate-pulse rounded-full bg-gradient-to-r from-red-500 to-rose-500 shadow-lg shadow-red-500/50" />
          <span className="text-sm font-semibold text-white bg-gradient-to-r from-purple-200 to-indigo-200 bg-clip-text text-transparent">
            {t('liveValidation')}
          </span>
        </div>
        <div className="flex gap-2">
          {headerContent}
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="text-white hover:bg-purple-500/20 border border-purple-500/30 hover:border-purple-400/50 transition-all"
            >
              {t('exitButton')}
            </Button>
          )}
        </div>
      </div>

      <div className="relative flex-1 bg-black">
        <iframe
          src={`${roomUrl}?minimal=true&background=off`}
          allow="camera; microphone; fullscreen; display-capture; autoplay"
          className="absolute inset-0 h-full w-full border-0"
          title="Whereby Video Call"
        />
      </div>
    </div>
  );
}
