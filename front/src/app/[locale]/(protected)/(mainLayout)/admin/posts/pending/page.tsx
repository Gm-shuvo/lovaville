'use client';

import { MediaDisplay } from '@/components/social/MediaDisplay';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type PendingPostModeration, useApprovePost, usePendingPosts, useRejectPost } from '@/hooks/api/useAdminApi';
import { AlertCircle, CheckCircle, FileText, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

/**
 * Admin Pending Posts Page
 *
 * Allows admin to review and moderate posts waiting for approval
 */
export default function AdminPendingPostsPage() {
  const { data: pendingPosts, isLoading } = usePendingPosts(100);
  const approvePost = useApprovePost();
  const rejectPost = useRejectPost();

  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set());

  const handleApprove = async (moderationId: string) => {
    setProcessingIds((prev) => new Set(prev).add(moderationId));
    try {
      await approvePost.mutateAsync({ moderationId });
    } finally {
      setProcessingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(moderationId);
        return newSet;
      });
    }
  };

  const handleReject = async (moderationId: string) => {
    setProcessingIds((prev) => new Set(prev).add(moderationId));
    try {
      await rejectPost.mutateAsync({ moderationId, reason: 'Rejected by admin' });
    } finally {
      setProcessingIds((prev) => {
        const newSet = new Set(prev);
        newSet.delete(moderationId);
        return newSet;
      });
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getAuthorDisplayName = (post: PendingPostModeration) => {
    if (!post.author) return 'Unknown User';
    return post.author.nickname || post.author.fullName ||
           `${post.author.firstName || ''} ${post.author.lastName || ''}`.trim() ||
           'User #' + post.author.id.substring(0, 8);
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-warning/10 rounded-lg">
            <FileText className="w-6 h-6 text-warning" />
          </div>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">Pending Posts</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Review and moderate posts waiting for approval
            </p>
          </div>
        </div>
        <Link href="/admin">
          <Button variant="outline">
            Back to Dashboard
          </Button>
        </Link>
      </div>

      {/* Stats Card */}
      <Card>
        <CardHeader>
          <CardTitle>Overview</CardTitle>
          <CardDescription>Posts currently awaiting moderation</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <AlertCircle className="h-5 w-5 text-warning" />
              <div>
                <p className="text-2xl font-bold text-warning">
                  {isLoading ? '...' : pendingPosts?.length || 0}
                </p>
                <p className="text-sm text-muted-foreground">Total Pending</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Posts List */}
      <div className="space-y-4">
        {isLoading ? (
          <Card>
            <CardContent className="py-12">
              <p className="text-center text-muted-foreground">Loading pending posts...</p>
            </CardContent>
          </Card>
        ) : !pendingPosts || pendingPosts.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center space-y-2">
                <CheckCircle className="h-12 w-12 text-success mx-auto" />
                <p className="text-lg font-medium">All caught up!</p>
                <p className="text-sm text-muted-foreground">
                  No posts are currently waiting for moderation.
                </p>
              </div>
            </CardContent>
          </Card>
        ) : (
          pendingPosts.map((post) => {
            const isProcessing = processingIds.has(post.id);

            return (
              <Card key={post.id} className="overflow-hidden">
                <CardHeader className="bg-muted/50">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-base">
                        Post by {getAuthorDisplayName(post)}
                      </CardTitle>
                      <CardDescription>
                        Submitted: {formatDate(new Date(post.createdAt))}
                      </CardDescription>
                    </div>
                    <Badge variant="outline" className="shrink-0">
                      {post.decision}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-6">
                  <div className="space-y-4">
                    {/* Content */}
                    {post.content && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Content:</p>
                        <div className="p-4 bg-muted/50 rounded-lg">
                          <p className="text-sm whitespace-pre-wrap">{post.content}</p>
                        </div>
                      </div>
                    )}

                    {/* Media */}
                    {post.media && post.media.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Media:</p>
                        <div className="rounded-lg overflow-hidden border border-border">
                          <MediaDisplay
                            media={post.media as Array<{
                              id: string;
                              fileKey: string;
                              url: string;
                              type: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'DOCUMENT';
                              order: number;
                            }>}
                          />
                        </div>
                      </div>
                    )}

                    {/* Tagged Users */}
                    {post.tags && post.tags.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Tagged Users:</p>
                        <div className="space-y-2">
                          {post.tags.map((tag) => (
                            <div
                              key={tag.userId}
                              className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium">
                                  {tag.user ? `@${tag.user.nickname}` : `User ID: ${tag.userId.slice(0, 8)}...`}
                                </span>
                                {tag.user && (
                                  <span className="text-xs text-muted-foreground">
                                    ({tag.user.fullName})
                                  </span>
                                )}
                              </div>
                              <Badge
                                variant={
                                  tag.status === 'APPROVED'
                                    ? 'default'
                                    : tag.status === 'REJECTED'
                                    ? 'destructive'
                                    : 'secondary'
                                }
                                className="shrink-0"
                              >
                                {tag.status === 'PENDING_APPROVAL' ? 'Pending Approval' : tag.status}
                              </Badge>
                            </div>
                          ))}
                        </div>
                        {post.tags.some((tag) => tag.status === 'PENDING_APPROVAL') && (
                          <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" />
                            Some tagged users haven&apos;t responded yet
                          </p>
                        )}
                      </div>
                    )}

                    {/* Metadata */}
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Author:</p>
                        <p className="font-medium">{getAuthorDisplayName(post)}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Content Type:</p>
                        <p className="font-medium capitalize">{post.contentType}</p>
                      </div>
                    </div>

                    {post.explanation && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">Explanation:</p>
                        <p className="text-sm text-muted-foreground italic">{post.explanation}</p>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center justify-end space-x-3 pt-4 border-t">
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleReject(post.id)}
                        disabled={isProcessing}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject
                      </Button>
                      <Button
                        variant="default"
                        size="sm"
                        onClick={() => handleApprove(post.id)}
                        disabled={isProcessing}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
