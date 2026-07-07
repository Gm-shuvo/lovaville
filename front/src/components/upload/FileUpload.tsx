'use client';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useCompleteUpload } from '@/hooks/api/useUploadApi';
import type { FileInfoDto } from '@app/common/client';
import { Camera, FileImage, Loader2, Upload, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { toast } from 'sonner';

interface FileUploadProps {
  purpose: 'profile_picture' | 'cover_picture';
  currentFileUrl?: string;
  onUploadSuccess: (fileInfo: FileInfoDto) => void;
  onUploadError?: (error: Error) => void;
  disabled?: boolean;
  className?: string;
  variant?: 'default' | 'avatar' | 'cover';
}

export function FileUpload({
  purpose,
  currentFileUrl,
  onUploadSuccess,
  onUploadError,
  disabled = false,
  className = '',
  variant = 'default',
}: FileUploadProps) {
  const t = useTranslations('upload');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragActive, setIsDragActive] = useState(false);
  const completeUploadMutation = useCompleteUpload();

  const handleFileUpload = useCallback(
    async (file: File) => {
      // Validate file type - only allow specific image types
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
      if (!allowedTypes.includes(file.type.toLowerCase())) {
        toast.error(t('validation.invalidImageType'));
        return;
      }

      // Validate file size (10MB limit for images)
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        toast.error(t('validation.fileSizeTooLarge', { size: 10 }));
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
          purpose,
        });

        if (progressInterval) clearInterval(progressInterval);
        setUploadProgress(100);

        // Call success callback
        onUploadSuccess(fileInfo);

        // Reset progress after success
        setTimeout(() => setUploadProgress(0), 1000);
      } catch (error) {
        // Clear progress interval on error
        if (progressInterval) clearInterval(progressInterval);
        setUploadProgress(0);

        const uploadError = error instanceof Error ? error : new Error('Upload failed');

        // Show specific error message from backend if available
        if (uploadError.message.includes('Content type') && uploadError.message.includes('not allowed')) {
          toast.error(t('validation.typeNotSupported'));
        } else if (uploadError.message.includes('File size')) {
          toast.error(t('validation.fileTooBig', { size: 10 }));
        } else {
          toast.error(uploadError.message || t('validation.uploadFailed'));
        }

        onUploadError?.(uploadError);
      }
    },
    [purpose, onUploadSuccess, onUploadError, completeUploadMutation, t],
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      setIsDragActive(false);
      if (acceptedFiles.length > 0) {
        handleFileUpload(acceptedFiles[0]);
      }
    },
    [handleFileUpload],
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
    disabled: disabled || completeUploadMutation.isPending,
  });

  const isUploading = completeUploadMutation.isPending;
  const showProgress = uploadProgress > 0;

  if (variant === 'avatar') {
    return (
      <div className={`relative ${className}`}>
        <div
          {...getRootProps()}
          className={`
            relative w-24 h-24 rounded-full border-2 border-dashed border-border
            hover:border-primary/50 transition-colors cursor-pointer
            ${isDragActive || dropzoneActive ? 'border-primary bg-primary/10' : ''}
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            ${isUploading ? 'pointer-events-none' : ''}
          `}
        >
          <input {...getInputProps()} />

          {currentFileUrl ? (
            <Image
              src={currentFileUrl}
              alt={t('labels.profile')}
              className='rounded-full object-cover'
              fill
            />
          ) : (
            <div className='w-full h-full rounded-full bg-muted flex items-center justify-center'>
              <Camera className='h-6 w-6 text-muted-foreground' />
            </div>
          )}

          {isUploading && (
            <div className='absolute inset-0 rounded-full bg-black/50 flex items-center justify-center'>
              <Loader2 className='h-6 w-6 text-white animate-spin' />
            </div>
          )}
        </div>

        {showProgress && (
          <div className='absolute -bottom-2 left-0 right-0'>
            <Progress value={uploadProgress} className='h-1' />
          </div>
        )}
      </div>
    );
  }

  if (variant === 'cover') {
    return (
      <div className={`relative ${className}`}>
        <div
          {...getRootProps()}
          className={`
            relative w-full h-32 rounded-lg border-2 border-dashed border-border
            hover:border-primary/50 transition-colors cursor-pointer
            ${isDragActive || dropzoneActive ? 'border-primary bg-primary/10' : ''}
            ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
            ${isUploading ? 'pointer-events-none' : ''}
          `}
        >
          <input {...getInputProps()} />

          {currentFileUrl ? (
            <Image
              src={currentFileUrl}
              alt={t('labels.cover')}
              className='rounded-lg object-cover'
              fill
            />
          ) : (
            <div className='w-full h-full rounded-lg bg-muted flex flex-col items-center justify-center'>
              <FileImage className='h-8 w-8 text-muted-foreground mb-2' />
              <p className='text-sm text-muted-foreground'>
                {t('instructions.dropCover')}
              </p>
            </div>
          )}

          {isUploading && (
            <div className='absolute inset-0 rounded-lg bg-black/50 flex items-center justify-center'>
              <Loader2 className='h-8 w-8 text-white animate-spin' />
            </div>
          )}
        </div>

        {showProgress && (
          <div className='absolute bottom-2 left-2 right-2'>
            <Progress value={uploadProgress} className='h-2' />
          </div>
        )}
      </div>
    );
  }

  // Default variant
  return (
    <div className={`space-y-4 ${className}`}>
      <div
        {...getRootProps()}
        className={`
          relative border-2 border-dashed border-border rounded-lg p-6
          hover:border-primary/50 transition-colors cursor-pointer
          ${isDragActive || dropzoneActive ? 'border-primary bg-primary/10' : ''}
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          ${isUploading ? 'pointer-events-none' : ''}
        `}
      >
        <input {...getInputProps()} />

        <div className='flex flex-col items-center justify-center space-y-4'>
          {isUploading ? (
            <Loader2 className='h-10 w-10 text-muted-foreground animate-spin' />
          ) : (
            <Upload className='h-10 w-10 text-muted-foreground' />
          )}

          <div className='text-center'>
            <p className='text-sm font-medium'>
              {isDragActive || dropzoneActive
                ? t('instructions.dropHere')
                : t('instructions.dragAndDrop')}
            </p>
            <p className='text-xs text-muted-foreground mt-1'>
              {t('instructions.supportedFormats', { size: 10 })}
            </p>
          </div>
        </div>
      </div>

      {showProgress && (
        <div className='space-y-2'>
          <div className='flex justify-between text-sm'>
            <span>{t('progress.uploading')}</span>
            <span>{uploadProgress}%</span>
          </div>
          <Progress value={uploadProgress} className='h-2' />
        </div>
      )}

      {currentFileUrl && !isUploading && (
        <div className='flex items-center space-x-2 p-3 bg-muted rounded-lg'>
          <div className='relative w-12 h-12 flex-shrink-0'>
            <Image
              src={currentFileUrl}
              alt={t('labels.uploaded')}
              className='rounded object-cover'
              fill
            />
          </div>
          <div className='flex-1 min-w-0'>
            <p className='text-sm font-medium truncate'>
              {t('progress.uploadSuccess')}
            </p>
            <p className='text-xs text-muted-foreground'>
              {purpose === 'profile_picture'
                ? t('labels.profilePicture')
                : t('labels.coverPicture')}
            </p>
          </div>
          <Button
            variant='ghost'
            size='sm'
            onClick={e => {
              e.stopPropagation();
              // TODO: Implement remove functionality
            }}
            disabled={disabled}
          >
            <X className='h-4 w-4' />
          </Button>
        </div>
      )}
    </div>
  );
}
