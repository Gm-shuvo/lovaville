'use client';

import { VideoPlayer } from '@/components/ui/VideoPlayer';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from '@/components/ui/carousel';
import { cn } from '@/lib/utils';
import { FileImage, FileText, Volume2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';

interface MediaItem {
  id: string;
  fileKey: string;
  url: string;
  type: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT';
  order: number;
}

interface MediaDisplayProps {
  media: MediaItem[];
  className?: string;
}

function SingleMediaItem({
  item,
  className = ''
}: {
  item: MediaItem;
  className?: string;
}) {
  const t = useTranslations('media');
  const [imageError, setImageError] = useState(false);

  switch (item.type) {
    case 'IMAGE':
      if (imageError) {
        return (
          <div className={cn(
            'bg-muted/20 rounded-lg flex items-center justify-center p-6 h-[300px]',
            className
          )}>
            <div className="text-center">
              <FileImage className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">{t('errors.imageUnavailable')}</p>
            </div>
          </div>
        );
      }

      return (
        <div className={cn(
          'w-full rounded-lg bg-muted/10 flex items-center justify-center p-2 h-[300px] md:h-[400px]',
          className
        )}>
          <div className="relative w-full h-full flex items-center justify-center">
            <Image
              src={item.url}
              alt={t('types.postImage')}
              fill
              className="object-contain"
              onError={() => setImageError(true)}
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 80vw, 70vw"
              priority
            />
          </div>
        </div>
      );

    case 'VIDEO':
      return (
        <div className={cn(
          'w-full rounded-lg bg-black/5 h-[300px] md:h-[400px]',
          className
        )}>
          <VideoPlayer
            src={item.url}
            className="w-full h-full"
            onPlay={() => console.log('Video started playing')}
            onPause={() => console.log('Video paused')}
            onTimeUpdate={(currentTime, duration) => {
              // Optional: Track video progress for analytics
              console.log(`Video progress: ${Math.round((currentTime / duration) * 100)}%`);
            }}
          />
        </div>
      );

    case 'AUDIO':
      return (
        <Card className={cn('p-6 min-h-[160px] flex items-center', className)}>
          <div className="flex items-center space-x-4 w-full">
            <div className="flex-shrink-0 bg-purple-100 dark:bg-gray-800 rounded-full p-4">
              <Volume2 className="h-8 w-8 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate mb-3">
                {t('types.audioFile')}
              </p>
              <audio
                src={item.url}
                controls
                className="w-full"
                preload="metadata"
              >
                {t('errors.browserNotSupport')}
              </audio>
            </div>
          </div>
        </Card>
      );

    case 'DOCUMENT':
      return (
        <Card className={cn('p-6 min-h-[160px] flex items-center', className)}>
          <div className="flex items-center space-x-4 w-full">
            <div className="flex-shrink-0 bg-purple-100 dark:bg-gray-800 rounded-full p-4">
              <FileText className="h-8 w-8 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate mb-2">
                {t('types.document')}
              </p>
              <p className="text-xs text-muted-foreground mb-3 truncate">
                {item.fileKey.split('/').pop()}
              </p>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-sm text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 transition-colors font-medium"
              >
                {t('actions.openDocument')}
              </a>
            </div>
          </div>
        </Card>
      );

    default:
      return (
        <Card className={cn('p-6 min-h-[160px] flex items-center justify-center text-center', className)}>
          <div>
            <FileImage className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">{t('errors.unsupportedMediaType')}</p>
          </div>
        </Card>
      );
  }
}

export function MediaDisplay({ media, className = '' }: MediaDisplayProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  // Sort media by order
  const sortedMedia = [...media].sort((a, b) => a.order - b.order);

  // Update current slide when carousel API changes
  useEffect(() => {
    if (!api) return;

    setCurrent(api.selectedScrollSnap());

    api.on("select", () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);

  // Navigate to specific slide
  const goToSlide = useCallback((index: number) => {
    api?.scrollTo(index);
  }, [api]);

  // Single item - no carousel needed
  if (sortedMedia.length === 1) {
    return (
      <div className={cn('w-full', className)}>
        <SingleMediaItem
          item={sortedMedia[0]}
          className="w-full"
        />
      </div>
    );
  }

  // Multiple items - use carousel with dots navigation
  return (
    <div className={cn('w-full', className)}>
      <Carousel
        className="w-full"
        setApi={setApi}
        opts={{
          align: "start",
          loop: true
        }}
      >
        <CarouselContent>
          {sortedMedia.map((item) => (
            <CarouselItem key={item.id} className="basis-full">
              <SingleMediaItem
                item={item}
                className="w-full"
              />
            </CarouselItem>
          ))}
        </CarouselContent>

        {/* Navigation buttons - only show if more than 1 item */}
        <CarouselPrevious className="left-2 md:left-4 bg-background/80 backdrop-blur-sm border-border/50 hover:bg-background/90" />
        <CarouselNext className="right-2 md:right-4 bg-background/80 backdrop-blur-sm border-border/50 hover:bg-background/90" />
      </Carousel>

      {/* Dot indicators */}
      <div className="flex justify-center mt-4 gap-2">
        {sortedMedia.map((_, index) => (
          <Button
            key={index}
            variant="ghost"
            size="sm"
            className={cn(
              "w-2 h-2 rounded-full p-0 transition-all duration-200",
              current === index
                ? "bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600"
                : "bg-gray-300 dark:bg-gray-600 hover:bg-purple-300 dark:hover:bg-gray-700"
            )}
            onClick={() => goToSlide(index)}
            aria-label={`Go to slide ${index + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
