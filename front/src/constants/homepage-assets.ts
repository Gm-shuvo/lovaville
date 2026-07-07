/**
 * Homepage assets hosted on CloudFront CDN
 */

export const HOMEPAGE_ASSETS = {
  heroVideo: {
    mp4: 'https://d33qtommlzih2k.cloudfront.net/assets/homepage/hero-video.mp4',
    webm: 'https://d33qtommlzih2k.cloudfront.net/assets/homepage/hero-video.webm',
    poster: 'https://d33qtommlzih2k.cloudfront.net/assets/homepage/hero-poster.jpg',
    alt: 'Lovaville community - Connect, travel, and build meaningful relationships',
  },
} as const;

export type HomepageAsset = typeof HOMEPAGE_ASSETS.heroVideo;
