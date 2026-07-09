'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { usePublishedAdminVideos } from '@/hooks/api/useAdminVideosApi';
import { cn } from '@/lib/utils';
import type { AdminVideoResponseDto } from '@app/common/client';
import { Play, Pause, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

function VideoCard({ video }: { video: AdminVideoResponseDto }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // useEffect(() => {
  //   const element = videoRef.current;
  //   if (!element) return;

  //   const observer = new IntersectionObserver(
  //     entries => {
  //       const [entry] = entries;
  //       if (!entry) return;

  //       if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
  //         element
  //           .play()
  //           .then(() => setIsPlaying(true))
  //           .catch(() => setIsPlaying(false));
  //       } else {
  //         element.pause();
  //         setIsPlaying(false);
  //       }
  //     },
  //     { threshold: [0.25, 0.6, 0.85] },
  //   );

  //   observer.observe(element);
  //   return () => observer.disconnect();
  // }, []);

  const handleTogglePlayback = () => {
    const element = videoRef.current;
    if (!element) return;

    if (element.paused) {
      element
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      element.pause();
      setIsPlaying(false);
    }
  };

  return (
    <Card className='w-[170px] shrink-0 snap-start overflow-hidden border border-border/40 bg-card/70 py-2 backdrop-blur-sm sm:w-[190px] sm:py-2 gap-2'>
      <CardHeader className='space-y-1 p-3 sm:p-3'>
        <h3 className='line-clamp-1 text-sm font-semibold sm:text-base'>
          {video.title}
        </h3>
        {video.description && (
          <p className='line-clamp-2 text-xs text-muted-foreground sm:text-sm'>
            {video.description}
          </p>
        )}
      </CardHeader>
      <CardContent className=' pt-0 sm:p-3 sm:pt-0'>
        <button
          type='button'
          onClick={handleTogglePlayback}
          className={cn(
            'group relative block w-full overflow-hidden rounded-xl bg-black',
            'aspect-[9/16]',
          )}
        >
          <video
            ref={videoRef}
            src={video.videoUrl}
            poster={video.thumbnailUrl}
            muted
            playsInline
            preload='metadata'
            controls={false}
            className='h-full w-full object-cover'
          />
          <span className='pointer-events-none absolute bottom-3 right-3 rounded-full bg-black/60 p-2 text-white'>
            {isPlaying ? (
              <Pause className='h-4 w-4' />
            ) : (
              <Play className='h-4 w-4' />
            )}
          </span>
        </button>
      </CardContent>
    </Card>
  );
}

export function OfficialVideoFeed() {
  const ref = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const pendingScrollIndexRef = useRef<number | null>(null);

  const scrollToIndex = (
    index: number,
    behavior: ScrollBehavior = 'smooth',
  ) => {
    const element = ref.current;
    if (!element) return;
    const child = element.children.item(index) as HTMLElement | null;
    if (!child) return;
    child.scrollIntoView({ behavior, block: 'nearest', inline: 'start' });
  };

  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = usePublishedAdminVideos(50);

  const videos = useMemo(
    () => data?.pages.flatMap(page => page.data) ?? [],
    [data],
  );

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      const maxLeft = element.scrollWidth - element.clientWidth;
      setCanScrollLeft(element.scrollLeft > 1);
      setCanScrollRight(element.scrollLeft < maxLeft - 1);

      const children = Array.from(element.children) as HTMLElement[];
      if (!children.length) return;

      const target = element.scrollLeft + element.clientWidth / 2;
      let nearestIndex = 0;
      let nearestDistance = Number.POSITIVE_INFINITY;
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        const center = child.offsetLeft + child.offsetWidth / 2;
        const distance = Math.abs(center - target);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = i;
        }
      }
      setActiveIndex(nearestIndex);
    };

    update();
    element.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      element.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [videos.length]);

  useLayoutEffect(() => {
    const index = pendingScrollIndexRef.current;
    if (index === null) return;
    if (index >= videos.length) return;

    pendingScrollIndexRef.current = null;
    requestAnimationFrame(() => scrollToIndex(index, 'smooth'));
  }, [videos.length]);

  const scrollByCard = (direction: 'left' | 'right') => {
    const container = ref.current;
    if (!container) return;

    const firstCard = container.firstElementChild as HTMLElement | null;
    if (!firstCard) return;

    const gap = 12; // gap-3 = 0.75rem = 12px
    const amount = firstCard.offsetWidth + gap;

    container.scrollBy({
      left: direction === 'left' ? -amount : amount,
      behavior: 'smooth',
    });
  };

  const handleLeftClick = () => {
    scrollByCard('left');
  };

  const handleRightClick = async () => {
    const container = ref.current;

    if (
      container &&
      container.scrollLeft + container.clientWidth < container.scrollWidth - 5
    ) {
      scrollByCard('right');
      return;
    }

    if (hasNextPage && !isFetchingNextPage) {
      await fetchNextPage();
    }
  };

  if (isLoading) {
    return (
      <section className='space-y-3'>
        <h2 className='text-lg font-semibold sm:text-xl'>Official Videos</h2>
        <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'>
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className='aspect-[9/16] animate-pulse rounded-xl bg-muted'
            />
          ))}
        </div>
      </section>
    );
  }

  if (isError) {
    return (
      <section className='space-y-3'>
        <h2 className='text-lg font-semibold sm:text-xl'>Official Videos</h2>
        <p className='text-sm text-muted-foreground'>
          {error.message || 'Failed to load videos'}
        </p>
      </section>
    );
  }

  if (!videos.length) {
    return null;
  }

  return (
    <section className='space-y-4'>
      <h2 className='text-lg font-semibold sm:text-xl'>Official Videos</h2>
      <div className='relative max-w-7xl'>
        <Button
          onClick={handleLeftClick}
          // disabled={!canScrollLeft}
          aria-label='Scroll left'
          className='absolute left-1 top-1/2 z-20 -translate-y-1/2 rounded-full bg-zinc-900/90 p-2 text-white shadow hover:bg-zinc-800 disabled:opacity-40'
        >
          <ChevronLeft />
        </Button>
        <div
          ref={ref}
          className='scrollbar-hide flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 py-2'
        >
          {videos.map(video => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
        <Button
          onClick={handleRightClick}
          disabled={(!canScrollRight && !hasNextPage) || isFetchingNextPage}
          aria-label='Scroll right'
          className='absolute right-1 top-1/2 z-20 -translate-y-1/2 rounded-full bg-zinc-900/90 p-2 text-white shadow hover:bg-zinc-800 disabled:opacity-40'
        >
          <ChevronRight className={isFetchingNextPage ? 'animate-spin' : ''} />
        </Button>
      </div>
    </section>
  );
}
