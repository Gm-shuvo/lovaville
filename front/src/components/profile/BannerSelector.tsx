'use client';

import { PREDEFINED_BANNERS } from '@/constants/predefined-banners';
import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';

interface BannerSelectorProps {
  selectedBanner?: string;
  onSelectBanner: (bannerUrl: string) => void;
}

export const BannerSelector = ({ selectedBanner, onSelectBanner }: BannerSelectorProps) => {
  const t = useTranslations('profile.bannerSelector');

  return (
    <div className='space-y-3'>
      <p className='text-sm text-muted-foreground'>
        {t('chooseBanner')}
      </p>

      <div className='grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[400px] overflow-y-auto pr-2'>
        {PREDEFINED_BANNERS.map((banner) => {
          const isSelected = selectedBanner === banner.url;

          return (
            <button
              key={banner.id}
              type='button'
              onClick={() => onSelectBanner(banner.url)}
              className={`relative aspect-[3/1] rounded-lg overflow-hidden border-2 transition-all duration-200 ${
                isSelected
                  ? 'border-primary shadow-lg ring-2 ring-primary/20'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <Image
                src={banner.url}
                alt={banner.alt}
                fill
                className='object-cover'
                sizes='(max-width: 640px) 50vw, 33vw'
              />

              {isSelected && (
                <div className='absolute inset-0 bg-primary/20 flex items-center justify-center'>
                  <div className='bg-primary rounded-full p-1'>
                    <Check className='w-4 h-4 text-primary-foreground' />
                  </div>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
