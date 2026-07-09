'use client';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { MediaPreview } from '@/types/messaging';
import { FileIcon, PlayIcon, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';

interface MediaPreviewProps {
  media: MediaPreview[];
  onRemove: (id: string) => void;
  className?: string;
}

interface MediaItemProps {
  item: MediaPreview;
  onRemove: (id: string) => void;
}

/**
 * Preview component for media attachments in message composer
 */
export function MediaPreview({ media, onRemove, className }: MediaPreviewProps) {
  if (media.length === 0) return null;

  return (
    <div className={cn('flex flex-wrap gap-2 p-3 border-t border-border', className)}>
      {media.map((item) => (
        <MediaItem key={item.id} item={item} onRemove={onRemove} />
      ))}
    </div>
  );
}

/**
 * Individual media item preview
 */
function MediaItem({ item, onRemove }: MediaItemProps) {
  const t = useTranslations('media');
  const tMessaging = useTranslations('messaging.media');
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [duration, setDuration] = useState<number | null>(null);

  // Extract media metadata
  useEffect(() => {
    if (item.type === 'image') {
      const img = document.createElement('img');
      img.onload = () => {
        setDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.src = item.url;
    } else if (item.type === 'video') {
      const video = document.createElement('video');
      video.onloadedmetadata = () => {
        setDimensions({ width: video.videoWidth, height: video.videoHeight });
        setDuration(video.duration);
      };
      video.src = item.url;
    }
  }, [item.url, item.type]);

  const handleRemove = useCallback(() => {
    onRemove(item.id);
  }, [item.id, onRemove]);

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return `0 ${t('fileSize.bytes')}`;
    const k = 1024;
    const sizes = [t('fileSize.bytes'), t('fileSize.kb'), t('fileSize.mb'), t('fileSize.gb')];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="relative group">
      <div className={cn(
        'relative w-24 h-24 sm:w-32 sm:h-32 rounded-lg overflow-hidden border border-border',
        'bg-muted flex items-center justify-center',
        item.uploading && 'opacity-70'
      )}>
        {/* Remove button */}
        <Button
          variant="destructive"
          size="sm"
          onClick={handleRemove}
          className={cn(
            'absolute -top-2 -right-2 h-6 w-6 p-0 rounded-full z-10',
            'opacity-0 group-hover:opacity-100 transition-opacity',
            'bg-destructive hover:bg-destructive/90'
          )}
        >
          <X className="h-3 w-3" />
        </Button>

        {/* Media content */}
        {item.type === 'image' && (
          <div className="relative w-full h-full">
            <Image
              src={item.url}
              alt={item.file.name}
              fill
              className="object-cover"
            />
          </div>
        )}

        {item.type === 'video' && (
          <div className="relative w-full h-full">
            <video
              src={item.url}
              className="w-full h-full object-cover"
              muted
            />
            {/* Play icon overlay */}
            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
              <PlayIcon className="h-6 w-6 text-white" />
            </div>
            {/* Duration badge */}
            {duration && (
              <div className="absolute bottom-1 right-1 bg-black/70 text-white text-xs px-1 rounded">
                {formatDuration(duration)}
              </div>
            )}
          </div>
        )}

        {(item.type === 'audio' || item.type === 'document') && (
          <div className="flex flex-col items-center justify-center text-center p-2">
            <FileIcon className="h-8 w-8 text-muted-foreground mb-1" />
            <span className="text-xs text-muted-foreground truncate max-w-full">
              {item.file.name}
            </span>
          </div>
        )}

        {/* Upload progress overlay */}
        {item.uploading && (
          <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center">
            <div className="w-3/4">
              <Progress value={0} className="h-1" />
            </div>
            <span className="text-white text-xs mt-1">{tMessaging('uploading')}</span>
          </div>
        )}

        {/* Error overlay */}
        {item.error && (
          <div className="absolute inset-0 bg-red-500/20 flex items-center justify-center">
            <span className="text-red-600 text-xs text-center px-1">
              {item.error}
            </span>
          </div>
        )}
      </div>

      {/* File info */}
      <div className="mt-1 text-xs text-muted-foreground text-center">
        <div className="truncate max-w-24 sm:max-w-32" title={item.file.name}>
          {item.file.name}
        </div>
        <div>{formatFileSize(item.file.size)}</div>
        {dimensions && (
          <div>{dimensions.width}×{dimensions.height}</div>
        )}
      </div>
    </div>
  );
}
