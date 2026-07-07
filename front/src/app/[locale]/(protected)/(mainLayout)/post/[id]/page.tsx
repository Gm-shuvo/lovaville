'use client';

import { PostCard } from '@/components/social/PostCard';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usePost } from '@/hooks/api/useSocialApi';
import { ArrowLeft } from 'lucide-react';
import { notFound, useParams, useRouter } from 'next/navigation';

export default function PostDetailsPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const { data: post, isLoading, error } = usePost(id);

  const handleBack = () => {
    router.back();
  };

  if (isLoading) {
    return (
      <div className='container mx-auto px-4 py-8 max-w-2xl'>
        <Card className='bg-card/60 backdrop-blur-sm animate-pulse'>
          <CardContent className='p-6 space-y-4'>
            <div className='flex space-x-3'>
              <div className='h-10 w-10 bg-muted rounded-full'></div>
              <div className='flex-1 space-y-2'>
                <div className='h-4 w-32 bg-muted rounded'></div>
                <div className='h-3 w-24 bg-muted rounded'></div>
              </div>
            </div>
            <div className='space-y-2'>
              <div className='h-4 w-full bg-muted rounded'></div>
              <div className='h-4 w-3/4 bg-muted rounded'></div>
            </div>
            <div className='h-48 bg-muted rounded-lg'></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !post) {
    notFound();
  }

  return (
    <div className='container mx-auto px-4 py-8 max-w-2xl'>
      <Button onClick={handleBack} variant='ghost' className='mb-4'>
        <ArrowLeft className='w-4 h-4' />
      </Button>
      <PostCard post={post} showComments className='mb-6' />
    </div>
  );
}
