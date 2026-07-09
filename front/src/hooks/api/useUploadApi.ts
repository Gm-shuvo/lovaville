'use client';

import { httpPost } from '@/lib/api';
import type {
  FileInfoDto,
  FileType,
  GetSignedUrlDto,
  SignedUrlResponseDto,
  UploadPurpose,
  UploadValidationResponseDto,
  ValidateFileDto
} from '@app/common/client';
import { UseMutationResult, UseQueryResult, useMutation, useQuery } from '@tanstack/react-query';

// File type mapping for validation
export const getFileTypeFromMimeType = (mimeType: string): string => {
  if (mimeType.startsWith('image/')) return 'image';
  if (mimeType.startsWith('video/')) return 'video';
  if (mimeType.startsWith('audio/')) return 'audio';
  return 'document';
};

// Get upload purpose based on context
export const getUploadPurpose = (context: 'post' | 'profile' | 'cover'): string => {
  switch (context) {
    case 'post': return 'post_media';
    case 'profile': return 'profile_picture';
    case 'cover': return 'cover_picture';
    default: return 'post_media';
  }
};

/**
 * Hook to get signed URL for file upload
 */
export function useGetSignedUrl(): UseMutationResult<SignedUrlResponseDto, Error, GetSignedUrlDto> {
  return useMutation({
    mutationFn: async (request: GetSignedUrlDto): Promise<SignedUrlResponseDto> => {
      return httpPost<SignedUrlResponseDto>('/uploads/signed-url', request);
    },
  });
}

/**
 * Hook to validate uploaded file
 */
export function useValidateFile(): UseMutationResult<UploadValidationResponseDto, Error, ValidateFileDto> {
  return useMutation({
    mutationFn: async (request: ValidateFileDto): Promise<UploadValidationResponseDto> => {
      return httpPost<UploadValidationResponseDto>('/uploads/validate', request);
    },
  });
}

/**
 * Hook to upload file to S3 using signed URL
 */
export function useUploadToS3(): UseMutationResult<void, Error, { file: File; signedUrl: string }> {
  return useMutation({
    mutationFn: async ({ file, signedUrl }: { file: File; signedUrl: string }): Promise<void> => {
      const response = await fetch(signedUrl, {
        method: 'PUT',
        body: file,
        headers: {
          'Content-Type': file.type,
        },
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.statusText}`);
      }
    },
  });
}

/**
 * Complete file upload flow: get signed URL -> upload to S3 -> validate
 */
export function useCompleteUpload(): UseMutationResult<FileInfoDto, Error, { file: File; purpose?: string }> {
  const getSignedUrl = useGetSignedUrl();
  const uploadToS3 = useUploadToS3();
  const validateFile = useValidateFile();

  return useMutation({
    mutationFn: async ({
      file,
      purpose = 'post_media'
    }: {
      file: File;
      purpose?: string;
    }): Promise<FileInfoDto> => {
      // Step 1: Get signed URL
      const signedUrlResponse = await getSignedUrl.mutateAsync({
        fileName: file.name,
        fileType: getFileTypeFromMimeType(file.type) as FileType,
        purpose: purpose as UploadPurpose,
        contentType: file.type,
      });

      // Step 2: Upload to S3
      await uploadToS3.mutateAsync({
        file,
        signedUrl: signedUrlResponse.signedUrl,
      });

      // Step 3: Validate and get file info
      const validation = await validateFile.mutateAsync({
        fileKey: signedUrlResponse.fileKey,
      });

      if (!validation.isValid || !validation.fileInfo) {
        throw new Error(validation.error || 'File validation failed');
      }

      return validation.fileInfo;
    },
  });
}

/**
 * Hook to upload multiple files
 */
export function useMultipleUpload(): UseMutationResult<FileInfoDto[], Error, { files: File[]; purpose?: string; onProgress?: (completed: number, total: number) => void }> {
  const completeUpload = useCompleteUpload();

  return useMutation({
    mutationFn: async ({
      files,
      purpose = 'post_media',
      onProgress
    }: {
      files: File[];
      purpose?: string;
      onProgress?: (completed: number, total: number) => void;
    }): Promise<FileInfoDto[]> => {
      const uploadPromises = files.map(async (file, index) => {
        try {
          const result = await completeUpload.mutateAsync({ file, purpose });
          onProgress?.(index + 1, files.length);
          return result;
        } catch (error) {
          console.error(`Failed to upload ${file.name}:`, error);
          throw error;
        }
      });

      return Promise.all(uploadPromises);
    },
  });
}

/**
 * Hook to get user's uploaded files
 */
export function useUserFiles(purpose?: string): UseQueryResult<FileInfoDto[], Error> {
  return useQuery({
    queryKey: ['uploads', 'user-files', purpose],
    queryFn: () => {
      const url = purpose ? `/uploads?purpose=${purpose}` : '/uploads';
      return httpPost<FileInfoDto[]>(url, {});
    },
    staleTime: 30 * 1000, // 30 seconds
  });
}

export default useCompleteUpload;
