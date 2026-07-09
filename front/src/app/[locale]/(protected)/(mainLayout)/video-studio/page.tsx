'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RequireModerator } from '@/guards/RouteGuard';
import {
  useAdminVideos,
  useCreateAdminVideo,
  useDeleteAdminVideo,
  usePublishAdminVideo,
  useUnpublishAdminVideo,
} from '@/hooks/api/useAdminVideosApi';
import { useCompleteUpload } from '@/hooks/api/useUploadApi';
import type { AdminVideoStatusDto, CreateAdminVideoDto } from '@app/common/client';
import { useState } from 'react';
import { toast } from 'sonner';

const MAX_VIDEO_SIZE_BYTES = 100 * 1024 * 1024;
const MAX_THUMB_SIZE_BYTES = 5 * 1024 * 1024;
const MAX_DURATION_SECONDS = 60;

function getVideoMetadata(file: File): Promise<{ width: number; height: number; duration: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');

    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      resolve({
        width: video.videoWidth,
        height: video.videoHeight,
        duration: video.duration,
      });
      URL.revokeObjectURL(url);
    };

    video.onerror = () => {
      reject(new Error('Unable to read video metadata'));
      URL.revokeObjectURL(url);
    };

    video.src = url;
  });
}

export default function VideoStudioPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<AdminVideoStatusDto>('DRAFT');
  const [publishDate, setPublishDate] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  const completeUpload = useCompleteUpload();
  const createVideo = useCreateAdminVideo();
  const publishVideo = usePublishAdminVideo();
  const unpublishVideo = useUnpublishAdminVideo();
  const deleteVideo = useDeleteAdminVideo();
  const { data, isLoading } = useAdminVideos(undefined, true);

  const validateVideo = async (file: File) => {
    if (!['video/mp4', 'video/webm'].includes(file.type)) {
      throw new Error('Only MP4 and WebM are accepted');
    }

    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      throw new Error('Video must be 100MB or less');
    }

    const metadata = await getVideoMetadata(file);

    if (metadata.duration > MAX_DURATION_SECONDS) {
      throw new Error('Video must be 60 seconds or shorter');
    }

    if (metadata.width >= metadata.height) {
      throw new Error('Video must be vertical');
    }

    const aspectRatio = metadata.width / metadata.height;
    if (aspectRatio < 0.55 || aspectRatio > 0.57) {
      throw new Error('Video must be approximately 9:16');
    }

    return {
      ...metadata,
      aspectRatio,
    };
  };

  const validateThumbnail = (file: File) => {
    if (!file.type.startsWith('image/')) {
      throw new Error('Thumbnail must be an image');
    }

    if (file.size > MAX_THUMB_SIZE_BYTES) {
      throw new Error('Thumbnail must be 5MB or less');
    }
  };

  const onSubmit = async () => {
    try {
      if (!title.trim()) {
        throw new Error('Title is required');
      }

      if (!videoFile) {
        throw new Error('Video file is required');
      }

      const metadata = await validateVideo(videoFile);

      const uploadedVideo = await completeUpload.mutateAsync({
        file: videoFile,
        purpose: 'admin_video',
      });

      let uploadedThumbnail: { url: string; fileKey: string } | null = null;
      if (thumbnailFile) {
        validateThumbnail(thumbnailFile);
        const uploadedThumbFile = await completeUpload.mutateAsync({
          file: thumbnailFile,
          purpose: 'admin_video_thumbnail',
        });
        uploadedThumbnail = {
          url: uploadedThumbFile.url,
          fileKey: uploadedThumbFile.fileKey,
        };
      }

      const payload: CreateAdminVideoDto = {
        title: title.trim(),
        description: description.trim() || undefined,
        videoUrl: uploadedVideo.url,
        videoFileKey: uploadedVideo.fileKey,
        thumbnailUrl: uploadedThumbnail?.url,
        thumbnailFileKey: uploadedThumbnail?.fileKey,
        status,
        publishedAt: publishDate ? new Date(publishDate) : undefined,
        mimeType: videoFile.type,
        videoDurationSec: Math.floor(metadata.duration),
        videoWidth: metadata.width,
        videoHeight: metadata.height,
        videoAspectRatio: Number(metadata.aspectRatio.toFixed(4)),
        videoSizeBytes: videoFile.size,
      };

      await createVideo.mutateAsync(payload);

      setTitle('');
      setDescription('');
      setStatus('DRAFT');
      setPublishDate('');
      setVideoFile(null);
      setThumbnailFile(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create video');
    }
  };

  return (
    <RequireModerator>
      <div className="container mx-auto space-y-6 p-4 sm:p-6">
        <Card>
          <CardHeader>
            <CardTitle>Video Studio</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Official update title"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Optional short description"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="video">Video (MP4/WebM, up to 60s, 100MB)</Label>
                <Input
                  id="video"
                  type="file"
                  accept="video/mp4,video/webm"
                  onChange={e => setVideoFile(e.target.files?.[0] ?? null)}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="thumbnail">Thumbnail (optional image)</Label>
                <Input
                  id="thumbnail"
                  type="file"
                  accept="image/*"
                  onChange={e => setThumbnailFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={status}
                  onChange={e => setStatus(e.target.value as AdminVideoStatusDto)}
                >
                  <option value="DRAFT">Draft</option>
                  <option value="PUBLISHED">Published</option>
                </select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="publishDate">Publish date (optional)</Label>
                <Input
                  id="publishDate"
                  type="datetime-local"
                  value={publishDate}
                  onChange={e => setPublishDate(e.target.value)}
                />
              </div>
            </div>

            <Button
              onClick={onSubmit}
              disabled={createVideo.isPending || completeUpload.isPending}
            >
              {createVideo.isPending || completeUpload.isPending ? 'Saving...' : 'Save video'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Existing videos</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-sm text-muted-foreground">Loading videos...</p>
            ) : !data?.data?.length ? (
              <p className="text-sm text-muted-foreground">No videos found.</p>
            ) : (
              <div className="space-y-3">
                {data.data.map(video => (
                  <div
                    key={video.id}
                    className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium">{video.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {video.status} {video.publishedAt ? `- ${new Date(video.publishedAt).toLocaleString()}` : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {video.status === 'DRAFT' ? (
                        <Button
                          size="sm"
                          onClick={() => publishVideo.mutate({ id: video.id })}
                          disabled={publishVideo.isPending}
                        >
                          Publish
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => unpublishVideo.mutate({ id: video.id })}
                          disabled={unpublishVideo.isPending}
                        >
                          Unpublish
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => deleteVideo.mutate({ id: video.id })}
                        disabled={deleteVideo.isPending}
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </RequireModerator>
  );
}
