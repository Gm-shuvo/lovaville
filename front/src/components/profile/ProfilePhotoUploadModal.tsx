'use client';

import { BannerSelector } from '@/components/profile/BannerSelector';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { useCompleteUpload } from '@/hooks/api/useUploadApi';
import type { FileInfoDto } from '@app/common/client';
import { FileImage, Loader2, Upload } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';

interface ProfilePhotoUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess: (fileInfo: FileInfoDto) => void;
  type: 'profile' | 'cover';
  currentImageUrl?: string;
}

export function ProfilePhotoUploadModal({
  isOpen,
  onClose,
  onUploadSuccess,
  type,
  currentImageUrl,
}: ProfilePhotoUploadModalProps) {
  const t = useTranslations('profile.photoUpload');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragActive, setIsDragActive] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedBannerUrl, setSelectedBannerUrl] = useState<string | undefined>(undefined);
  const completeUploadMutation = useCompleteUpload();

  const handleFileUpload = useCallback(
    async (file: File) => {
      // Validate file type - only allow specific image types
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type.toLowerCase())) {
        toast.error(t('invalidFile'));
        return;
      }

      // Validate file size (10MB limit for images)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        toast.error(t('fileTooLarge'));
        return;
      }

      let progressInterval: NodeJS.Timeout | null = null;

      try {
        setUploadProgress(0);

        // Simulate progress for better UX
        progressInterval = setInterval(() => {
          setUploadProgress(prev => {
            if (prev >= 90) {
              if (progressInterval) clearInterval(progressInterval);
              return 90;
            }
            return prev + 10;
          });
        }, 200);

        const fileInfo = await completeUploadMutation.mutateAsync({
          file,
          purpose: type === 'profile' ? 'profile_picture' : 'cover_picture',
        });

        if (progressInterval) clearInterval(progressInterval);
        setUploadProgress(100);

        // Call success callback
        onUploadSuccess(fileInfo);

        // Reset state and close modal
        setTimeout(() => {
          setUploadProgress(0);
          setPreviewUrl(null);
          setSelectedFile(null);
          onClose();
        }, 1000);
      } catch (error) {
        // Clear progress interval on error
        if (progressInterval) clearInterval(progressInterval);
        setUploadProgress(0);

        const uploadError = error instanceof Error ? error : new Error('Upload failed');

        // Show specific error message from backend if available
        if (uploadError.message.includes('Content type') && uploadError.message.includes('not allowed')) {
          toast.error(t('typeNotSupported'));
        } else if (uploadError.message.includes('File size')) {
          toast.error(t('fileTooBig'));
        } else {
          toast.error(uploadError.message || t('uploadFailed'));
        }

        // Reset preview state on error
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl(null);
        setSelectedFile(null);
      }
    },
    [type, onUploadSuccess, onClose, completeUploadMutation, previewUrl, t],
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      setIsDragActive(false);
      if (acceptedFiles.length > 0) {
        const file = acceptedFiles[0];
        setSelectedFile(file);

        // Create preview URL
        const preview = URL.createObjectURL(file);
        setPreviewUrl(preview);
      }
    },
    [],
  );

  const {
    getRootProps,
    getInputProps,
    isDragActive: dropzoneActive,
  } = useDropzone({
    onDrop,
    onDragEnter: () => setIsDragActive(true),
    onDragLeave: () => setIsDragActive(false),
    accept: {
      'image/jpeg': ['.jpeg', '.jpg'],
      'image/png': ['.png'],
      'image/gif': ['.gif'],
      'image/webp': ['.webp'],
    },
    multiple: false,
    disabled: completeUploadMutation.isPending,
  });

  const handleUpload = () => {
    if (selectedFile) {
      handleFileUpload(selectedFile);
    }
  };

  const handleBannerSelect = () => {
    if (selectedBannerUrl) {
      // For predefined banners, we call onUploadSuccess with a fake FileInfoDto
      // The URL is already complete from CloudFront
      onUploadSuccess({ url: selectedBannerUrl } as FileInfoDto);
      handleCancel();
    }
  };

  const handleCancel = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setSelectedFile(null);
    setSelectedBannerUrl(undefined);
    setUploadProgress(0);
    onClose();
  };

  const isUploading = completeUploadMutation.isPending;
  const showProgress = uploadProgress > 0;
  const canSubmit = type === 'cover' ? selectedBannerUrl : selectedFile;

  return (
    <Dialog open={isOpen} onOpenChange={handleCancel}>
      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {type === 'profile' ? t('profilePhoto') : t('coverPhoto')}
          </DialogTitle>
          <DialogDescription>
            {type === 'cover'
              ? t('chooseBanner')
              : t('uploadImage')
            }
          </DialogDescription>
        </DialogHeader>

        <div className='space-y-4'>
          {/* Current Image Preview */}
          {currentImageUrl && !previewUrl && type === 'profile' && (
            <div className='space-y-2'>
              <p className='text-sm text-muted-foreground'>{t('currentPhoto', { type })}</p>
              <div className='relative rounded-lg overflow-hidden aspect-square w-24 h-24 mx-auto'>
                <Image
                  src={currentImageUrl}
                  alt={`Current ${type} photo`}
                  className='object-cover'
                  fill
                />
              </div>
            </div>
          )}

          {/* Banner selector for cover, upload for profile */}
          {type === 'cover' ? (
            <BannerSelector
              selectedBanner={selectedBannerUrl}
              onSelectBanner={setSelectedBannerUrl}
            />
          ) : (
            // Profile photo: upload only (no tabs)
            <>
              {/* File Preview */}
              {previewUrl && (
                <div className='space-y-2'>
                  <p className='text-sm text-muted-foreground'>{t('newPreview')}</p>
                  <div className='relative rounded-lg overflow-hidden aspect-square w-24 h-24 mx-auto'>
                    <Image
                      src={previewUrl}
                      alt='Preview'
                      className='object-cover'
                      fill
                    />
                  </div>
                </div>
              )}

              {/* Upload Area */}
              {!isUploading && (
                <div
                  {...getRootProps()}
                  className={`
                    border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors
                    ${isDragActive || dropzoneActive
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:border-primary/50 hover:bg-muted/50'
                    }
                  `}
                >
                  <input {...getInputProps()} />
                  <div className='space-y-2'>
                    {previewUrl ? (
                      <>
                        <FileImage className='h-8 w-8 mx-auto text-muted-foreground' />
                        <p className='text-sm text-muted-foreground'>
                          {t('selectDifferent')}
                        </p>
                      </>
                    ) : (
                      <>
                        <Upload className='h-8 w-8 mx-auto text-muted-foreground' />
                        <p className='text-sm text-muted-foreground'>
                          {isDragActive || dropzoneActive
                            ? t('dropHere')
                            : t('dropOrClick')
                          }
                        </p>
                        <p className='text-xs text-muted-foreground'>
                          {t('supportedFormats')}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              )}

              {/* Upload Progress */}
              {showProgress && (
                <div className='space-y-2'>
                  <div className='flex items-center justify-between text-sm'>
                    <span className='text-muted-foreground'>{t('uploading')}</span>
                    <span className='font-medium'>{uploadProgress}%</span>
                  </div>
                  <Progress value={uploadProgress} className='h-2' />
                </div>
              )}

              {/* Loading State */}
              {isUploading && !showProgress && (
                <div className='flex items-center justify-center py-8'>
                  <Loader2 className='h-8 w-8 animate-spin text-primary' />
                  <span className='ml-2 text-sm text-muted-foreground'>
                    {t('preparingUpload')}
                  </span>
                </div>
              )}
            </>
          )}

          {/* Action Buttons */}
          <div className='flex justify-end space-x-2 pt-4'>
            <Button
              variant='outline'
              onClick={handleCancel}
              disabled={isUploading}
            >
              {t('cancel')}
            </Button>
            <Button
              onClick={type === 'cover' ? handleBannerSelect : handleUpload}
              disabled={!canSubmit || isUploading}
              className='min-w-[80px]'
            >
              {isUploading ? (
                <>
                  <Loader2 className='w-4 h-4 mr-2 animate-spin' />
                  {t('uploading')}
                </>
              ) : (
                type === 'cover' ? t('select') : t('upload')
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
