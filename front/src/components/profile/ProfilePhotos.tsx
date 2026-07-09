'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageModal } from '@/components/ui/image-modal';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  PhotoAlbumType,
  PrivateAlbumAccessStatus,
  useCheckAlbumAccess,
  useCreatePhoto,
  useDeletePhoto,
  useMyAccessRequestStatus,
  useRequestPrivateAlbumAccess,
  useUserPhotos,
} from '@/hooks/api/usePhotoApi';
import { useCompleteUpload } from '@/hooks/api/useUploadApi';
import { Clock, Image as ImageIcon, Lock, Loader2, Trash2, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState } from 'react';
import { toast } from 'sonner';

const getTimeRemaining = (
  expiresAt: Date | string,
  tTime: ReturnType<typeof useTranslations>,
): string => {
  const now = new Date();
  const expiry = new Date(expiresAt);
  const diff = expiry.getTime() - now.getTime();

  if (diff <= 0) return tTime('expired');

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  if (days > 0) return tTime('daysAndHours', { days, hours });
  if (hours > 0) return tTime('hours', { hours });

  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return tTime('minutes', { minutes });
};

interface ProfilePhotosProps {
  userId: string;
  isOwnProfile: boolean;
}

export const ProfilePhotos = ({ userId, isOwnProfile }: ProfilePhotosProps) => {
  const t = useTranslations('profile.photos');
  const tTime = useTranslations('profile.timeRemaining');
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [selectedAlbumType, setSelectedAlbumType] = useState<PhotoAlbumType>(PhotoAlbumType.PUBLIC);

  const { data: photosData, isLoading, error } = useUserPhotos(userId);
  const { data: accessCheck } = useCheckAlbumAccess(!isOwnProfile ? userId : undefined);
  const { data: myRequestStatus } = useMyAccessRequestStatus(!isOwnProfile ? userId : undefined);
  const createPhotoMutation = useCreatePhoto();
  const deletePhotoMutation = useDeletePhoto();
  const uploadMutation = useCompleteUpload();
  const requestAccessMutation = useRequestPrivateAlbumAccess();

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error(t('invalidFile'));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error(t('fileTooLarge'));
      return;
    }

    try {
      setUploading(true);

      const uploadResult = await uploadMutation.mutateAsync({
        file,
        purpose: 'post_media',
      });

      await createPhotoMutation.mutateAsync({
        url: uploadResult.url,
        albumType: selectedAlbumType,
      });

      toast.success(t('uploadSuccess'));
      e.target.value = '';
    } catch (error) {
      console.error('Error uploading photo:', error);
      toast.error(t('uploadFailed'));
    } finally {
      setUploading(false);
    }
  };

  const handleDeletePhoto = async (photoId: string) => {
    if (!confirm(t('deleteConfirm'))) return;

    try {
      await deletePhotoMutation.mutateAsync(photoId);
      toast.success(t('deleteSuccess'));
    } catch (error) {
      console.error('Error deleting photo:', error);
      toast.error(t('deleteFailed'));
    }
  };

  if (isLoading) {
    return (
      <Card className='bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl'>
        <CardHeader>
          <CardTitle className='text-xl font-bold'>
            <span className='!text-purple-700 dark:!text-purple-300'>{t('title')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className='p-8 text-center'>
          <Loader2 className='h-8 w-8 animate-spin mx-auto text-muted-foreground' />
          <p className='text-sm text-muted-foreground mt-4'>{t('loadingPhotos')}</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className='bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl'>
        <CardHeader>
          <CardTitle className='text-xl font-bold'>
            <span className='!text-purple-700 dark:!text-purple-300'>{t('title')}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className='p-8 text-center'>
          <div className='flex flex-col items-center space-y-4'>
            <div className='p-4 bg-error/10 rounded-full'>
              <ImageIcon className='h-12 w-12 text-error' />
            </div>
            <div>
              <h3 className='text-lg font-semibold text-foreground'>
                {t('failedToLoad')}
              </h3>
              <p className='text-sm text-muted-foreground mt-1'>
                {t('failedDescription')}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const photos = photosData?.photos || [];
  const publicPhotos = photos.filter((p) => p.albumType === PhotoAlbumType.PUBLIC);
  const privatePhotos = photos.filter((p) => p.albumType === PhotoAlbumType.PRIVATE);

  const renderPhotoGrid = (photosList: typeof photos, showLockIcon = false) => {
    if (photosList.length === 0) {
      return (
        <div className='text-center py-12'>
          <div className='flex flex-col items-center space-y-4'>
            <div className='p-4 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-full'>
              <ImageIcon className='h-12 w-12 text-purple-600 dark:text-purple-400' />
            </div>
            <div>
              <h3 className='text-lg font-semibold text-foreground'>{t('noPhotos')}</h3>
              <p className='text-sm text-muted-foreground mt-1'>
                {isOwnProfile ? t('uploadFirstPhoto') : t('userHasNoPhotos')}
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className='grid grid-cols-2 sm:grid-cols-3 gap-4'>
        {photosList.map((photo) => (
          <div
            key={photo.id}
            className='group relative aspect-square rounded-lg overflow-hidden bg-muted cursor-pointer'
            onClick={() => setSelectedImage(photo.url)}
          >
            <Image
              src={photo.url}
              alt='Photo'
              fill
              className='object-cover transition-transform duration-300 group-hover:scale-110'
            />
            {isOwnProfile && showLockIcon && (
              <div className='absolute top-2 right-2 p-2 bg-black/60 rounded-full'>
                <Lock className='h-4 w-4 text-white' />
              </div>
            )}
            {isOwnProfile && (
              <div className='absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors duration-300 flex items-center justify-center'>
                <Button
                  size='sm'
                  variant='destructive'
                  className='opacity-0 group-hover:opacity-100 transition-opacity duration-300'
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeletePhoto(photo.id);
                  }}
                >
                  <Trash2 className='h-4 w-4' />
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    );
  };

  return (
    <>
      <Card className='bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl'>
        <CardHeader>
          <CardTitle className='text-xl font-bold flex items-center justify-between'>
            <span className='!text-purple-700 dark:!text-purple-300'>{t('title')}</span>
            {photos.length > 0 && (
              <span className='text-sm font-normal text-muted-foreground'>
                {t('photoCount', { count: photos.length })}
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue='public' className='w-full'>
            <TabsList className='w-full mb-6 bg-purple-100/50 dark:bg-gray-800/50 p-1 rounded-xl'>
              <TabsTrigger value='public' className='flex-1 rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:text-purple-700 dark:data-[state=active]:text-purple-300 data-[state=active]:shadow-sm hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-gray-700/50 transition-all'>
                {t('publicAlbum', { count: publicPhotos.length })}
              </TabsTrigger>
              <TabsTrigger value='private' className='flex-1 rounded-lg data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:text-purple-700 dark:data-[state=active]:text-purple-300 data-[state=active]:shadow-sm hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-gray-700/50 transition-all'>
                <Lock className='h-4 w-4 mr-2' />
                {t('privateAlbum', { count: privatePhotos.length })}
              </TabsTrigger>
            </TabsList>

            <TabsContent value='public'>
              {isOwnProfile && (
                <div className='mb-6'>
                  <label htmlFor='photo-upload-public'>
                    <Button
                      type='button'
                      variant='outline'
                      disabled={uploading}
                      className='w-full bg-white/80 dark:bg-gray-800/80 hover:bg-purple-50 dark:hover:bg-purple-900/30 border-purple-200 dark:border-purple-800 hover:border-purple-400 dark:hover:border-purple-600 text-purple-700 dark:text-purple-300'
                      onClick={() => {
                        setSelectedAlbumType(PhotoAlbumType.PUBLIC);
                        document.getElementById('photo-upload-public')?.click();
                      }}
                    >
                      {uploading && selectedAlbumType === PhotoAlbumType.PUBLIC ? (
                        <>
                          <Loader2 className='h-4 w-4 mr-2 animate-spin' />
                          {t('uploading')}
                        </>
                      ) : (
                        <>
                          <Upload className='h-4 w-4 mr-2' />
                          {t('uploadToPublic')}
                        </>
                      )}
                    </Button>
                  </label>
                  <input
                    id='photo-upload-public'
                    type='file'
                    accept='image/*'
                    className='hidden'
                    onChange={handleFileSelect}
                    disabled={uploading}
                  />
                </div>
              )}
              {renderPhotoGrid(publicPhotos, false)}
            </TabsContent>

            <TabsContent value='private'>
              {isOwnProfile && (
                <div className='mb-6'>
                  <label htmlFor='photo-upload-private'>
                    <Button
                      type='button'
                      variant='outline'
                      disabled={uploading}
                      className='w-full bg-white/80 dark:bg-gray-800/80 hover:bg-purple-50 dark:hover:bg-purple-900/30 border-purple-200 dark:border-purple-800 hover:border-purple-400 dark:hover:border-purple-600 text-purple-700 dark:text-purple-300'
                      onClick={() => {
                        setSelectedAlbumType(PhotoAlbumType.PRIVATE);
                        document.getElementById('photo-upload-private')?.click();
                      }}
                    >
                      {uploading && selectedAlbumType === PhotoAlbumType.PRIVATE ? (
                        <>
                          <Loader2 className='h-4 w-4 mr-2 animate-spin' />
                          {t('uploading')}
                        </>
                      ) : (
                        <>
                          <Upload className='h-4 w-4 mr-2' />
                          <Lock className='h-4 w-4 mr-2' />
                          {t('uploadToPrivate')}
                        </>
                      )}
                    </Button>
                  </label>
                  <input
                    id='photo-upload-private'
                    type='file'
                    accept='image/*'
                    className='hidden'
                    onChange={handleFileSelect}
                    disabled={uploading}
                  />
                </div>
              )}

              {!isOwnProfile && accessCheck?.canViewPrivate && accessCheck.expiresAt && (
                <div className='mb-6 flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg'>
                  <Clock className='h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0' />
                  <p className='text-sm text-amber-800 dark:text-amber-200'>
                    {t('accessExpiresIn', { time: getTimeRemaining(accessCheck.expiresAt, tTime) })}
                  </p>
                </div>
              )}

              {!isOwnProfile && !accessCheck?.canViewPrivate ? (
                <div className='text-center py-12'>
                  <div className='flex flex-col items-center space-y-4'>
                    <div className='p-4 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-full'>
                      <Lock className='h-12 w-12 text-purple-600 dark:text-purple-400' />
                    </div>
                    <div>
                      <h3 className='text-lg font-semibold text-foreground'>{t('privateAlbumTitle')}</h3>
                      <p className='text-sm text-muted-foreground mt-1'>
                        {myRequestStatus?.status === PrivateAlbumAccessStatus.PENDING
                          ? t('requestPending')
                          : t('requestAccess')}
                      </p>
                    </div>
                    <Button
                      onClick={() => {
                        requestAccessMutation.mutate(
                          { ownerId: userId },
                          {
                            onSuccess: () => toast.success(t('accessRequested')),
                            onError: () => toast.error(t('accessRequestFailed')),
                          }
                        );
                      }}
                      disabled={
                        requestAccessMutation.isPending ||
                        myRequestStatus?.status === PrivateAlbumAccessStatus.PENDING
                      }
                      className='bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-700 hover:via-violet-700 hover:to-indigo-700 text-white'
                    >
                      {requestAccessMutation.isPending ? (
                        <>
                          <Loader2 className='h-4 w-4 mr-2 animate-spin' />
                          {t('requesting')}
                        </>
                      ) : myRequestStatus?.status === PrivateAlbumAccessStatus.PENDING ? (
                        t('requestPendingButton')
                      ) : (
                        t('requestAccess')
                      )}
                    </Button>
                  </div>
                </div>
              ) : (
                renderPhotoGrid(privatePhotos, isOwnProfile)
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Image modal */}
      {selectedImage && (
        <ImageModal
          src={selectedImage}
          alt='Photo'
          isOpen={!!selectedImage}
          onClose={() => setSelectedImage(null)}
        />
      )}
    </>
  );
};
