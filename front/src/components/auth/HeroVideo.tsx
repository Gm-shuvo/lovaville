'use client';

import { HOMEPAGE_ASSETS } from '@/constants/homepage-assets';
import { useEffect, useRef, useState } from 'react';

interface HeroVideoProps {
  className?: string;
  autoPlay?: boolean;
  muted?: boolean;
  loop?: boolean;
  playsInline?: boolean;
}

export function HeroVideo({
  className = '',
  autoPlay = false,
  muted = false,
  loop = true,
  playsInline = true,
}: HeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(muted);

  const handleVideoClick = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play();
      video.muted = false;
      setIsMuted(false);
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleCanPlay = () => {
      setIsLoaded(true);
    };

    const handleError = () => {
      setHasError(true);
    };

    video.addEventListener('canplay', handleCanPlay);
    video.addEventListener('error', handleError);

    return () => {
      video.removeEventListener('canplay', handleCanPlay);
      video.removeEventListener('error', handleError);
    };
  }, []);

  if (hasError) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10`}
        role="img"
        aria-label={HOMEPAGE_ASSETS.heroVideo.alt}
      />
    );
  }

  return (
    <div className={`relative ${className} cursor-pointer group`} onClick={handleVideoClick}>
      {!isLoaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-primary/5 to-accent/10 animate-pulse" />
      )}

      <video
        ref={videoRef}
        className={`w-full h-full object-cover transition-opacity duration-700 ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        }`}
        poster={HOMEPAGE_ASSETS.heroVideo.poster}
        autoPlay={autoPlay}
        muted={isMuted}
        loop={loop}
        playsInline={playsInline}
        preload="metadata"
        aria-label={HOMEPAGE_ASSETS.heroVideo.alt}
      >
        <source src={HOMEPAGE_ASSETS.heroVideo.webm} type="video/webm" />
        <source src={HOMEPAGE_ASSETS.heroVideo.mp4} type="video/mp4" />
        {HOMEPAGE_ASSETS.heroVideo.alt}
      </video>

      <div className="absolute inset-0 bg-gradient-to-br from-black/20 via-transparent to-black/10 pointer-events-none" />

      {/* Play/Pause indicator - Always visible on mobile, hover on desktop when playing */}
      {isLoaded && (
        <div className={`absolute inset-0 flex items-center justify-center transition-opacity duration-300 pointer-events-none ${
          isPlaying ? 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100' : 'opacity-100'
        }`}>
          <div className="bg-black/50 backdrop-blur-sm rounded-full p-4">
            {isPlaying ? (
              <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
              </svg>
            ) : (
              <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </div>
        </div>
      )}

      {/* Tap to play hint - Mobile only, shows when not playing */}
      {isLoaded && !isPlaying && (
        <div className="absolute bottom-4 left-4 sm:hidden bg-black/50 backdrop-blur-sm rounded-full px-3 py-1.5 pointer-events-none">
          <span className="text-white text-xs font-medium">Tap to play</span>
        </div>
      )}

      {/* Sound indicator - Always visible on mobile, hover on desktop when playing */}
      {isLoaded && (
        <div className={`absolute bottom-4 right-4 bg-black/50 backdrop-blur-sm rounded-full p-2 transition-opacity duration-300 pointer-events-none ${
          isPlaying ? 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100' : 'opacity-100'
        }`}>
          {isMuted ? (
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
            </svg>
          ) : (
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            </svg>
          )}
        </div>
      )}
    </div>
  );
}
