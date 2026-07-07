/**
 * Predefined banner images for user profiles
 * Uploaded to S3/CloudFront CDN
 */
export const PREDEFINED_BANNERS = [
  {
    id: 'jungle',
    url: 'https://d33qtommlzih2k.cloudfront.net/users/0677cc76-6597-42b7-b17c-8f90e524f835/cover_picture/1760965751936-6a8e6ac0-2ea1-4363-bc09-cd05b0acee22-Cover_Jungle_profile_image_for_lovaville.PNG',
    alt: 'Jungle theme banner',
  },
  {
    id: 'raver',
    url: 'https://d33qtommlzih2k.cloudfront.net/users/0677cc76-6597-42b7-b17c-8f90e524f835/cover_picture/1760965753301-1bbbb1bf-fee7-40fd-8c99-63832192a93e-Cover_Raver_profile_image_for_lovaville.PNG',
    alt: 'Raver theme banner',
  },
  {
    id: 'winter',
    url: 'https://d33qtommlzih2k.cloudfront.net/users/0677cc76-6597-42b7-b17c-8f90e524f835/cover_picture/1760965754572-dcd6fcc0-1a41-4c7e-a90d-9250ef3548e0-Cover_Winter_profile_image_for_lovaville.PNG',
    alt: 'Winter theme banner',
  },
  {
    id: 'beach',
    url: 'https://d33qtommlzih2k.cloudfront.net/users/0677cc76-6597-42b7-b17c-8f90e524f835/cover_picture/1760965755018-06526e52-1301-4517-83ec-dfd376f1005d-Cover_beach_profile_image_for_lovaville.PNG',
    alt: 'Beach theme banner',
  },
  {
    id: 'beach-clean',
    url: 'https://d33qtommlzih2k.cloudfront.net/users/0677cc76-6597-42b7-b17c-8f90e524f835/cover_picture/1760965755364-d4d3f624-35b9-4dac-b391-fff9680f4444-beach_without_sticker.PNG',
    alt: 'Beach banner (clean version)',
  },
  {
    id: 'jungle-clean',
    url: 'https://d33qtommlzih2k.cloudfront.net/users/0677cc76-6597-42b7-b17c-8f90e524f835/cover_picture/1760965755721-8527843a-18b1-4de5-8e43-1afb88d8db95-jungle_sans_sticker.PNG',
    alt: 'Jungle banner (clean version)',
  },
  {
    id: 'rave-clean',
    url: 'https://d33qtommlzih2k.cloudfront.net/users/0677cc76-6597-42b7-b17c-8f90e524f835/cover_picture/1760965756548-13113330-53ef-4d74-bd02-b9028fae8805-rave_without_sticker.PNG',
    alt: 'Rave banner (clean version)',
  },
  {
    id: 'winter-clean',
    url: 'https://d33qtommlzih2k.cloudfront.net/users/0677cc76-6597-42b7-b17c-8f90e524f835/cover_picture/1760965756804-9176f0eb-a8d9-4ca6-80b3-61a1925d91ab-winter_without_sticker.PNG',
    alt: 'Winter banner (clean version)',
  },
] as const;

export type PredefinedBanner = typeof PREDEFINED_BANNERS[number];
