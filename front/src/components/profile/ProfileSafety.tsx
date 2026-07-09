'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { useCreateRating, useHasUserRated, useUserRatings } from '@/hooks/api/useRatingApi';
import { useHasReportedUser } from '@/hooks/api/useProfileReportApi';
import { ReportProfileModal } from '@/components/profile/ReportProfileModal';
import { AlertTriangle, Loader2, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

interface ProfileSafetyProps {
  userId: string;
  isOwnProfile: boolean;
  userNickname: string;
}

export const ProfileSafety = ({ userId, isOwnProfile, userNickname }: ProfileSafetyProps) => {
  const t = useTranslations('profile.safety');
  const [selectedScore, setSelectedScore] = useState(0);
  const [hoveredScore, setHoveredScore] = useState(0);
  const [comment, setComment] = useState('');
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const { data: ratingsData, isLoading, error } = useUserRatings(userId);
  const { data: hasRatedData } = useHasUserRated(isOwnProfile ? undefined : userId);
  const { data: hasReported } = useHasReportedUser(isOwnProfile ? undefined : userId);
  const createRatingMutation = useCreateRating();

  const handleSubmitRating = async () => {
    if (selectedScore === 0) {
      toast.error(t('selectRating'));
      return;
    }

    try {
      await createRatingMutation.mutateAsync({
        ratedUserId: userId,
        score: selectedScore,
        comment: comment.trim() || undefined,
      });

      toast.success(t('ratingSuccess'));
      setSelectedScore(0);
      setComment('');
    } catch (error) {
      console.error('Error submitting rating:', error);
      toast.error(t('ratingFailed'));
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
          <p className='text-sm text-muted-foreground mt-4'>{t('loadingRatings')}</p>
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
              <Star className='h-12 w-12 text-error' />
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

  const ratings = ratingsData?.ratings || [];
  const hasRated = hasRatedData?.hasRated || false;

  return (
    <Card className='bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl'>
      <CardHeader>
        <CardTitle className='text-xl font-bold flex items-center justify-between'>
          <span className='!text-purple-700 dark:!text-purple-300'>{t('title')}</span>
          {ratings.length > 0 && ratingsData?.averageScore && (
            <div className='flex items-center space-x-2'>
              <Star className='h-5 w-5 fill-yellow-500 text-yellow-500' />
              <span className='text-lg font-bold'>
                {ratingsData.averageScore.toFixed(1)}
              </span>
              <span className='text-sm font-normal text-muted-foreground'>
                ({t('ratingCount', { count: ratings.length })})
              </span>
            </div>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className='space-y-6'>
        {/* Rating form - only show if not own profile and hasn't rated */}
        {!isOwnProfile && !hasRated && (
          <div className='p-4 bg-purple-50/50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800/30 rounded-xl space-y-4'>
            <div>
              <label className='text-sm font-medium'>{t('rateUser')}</label>
              <div className='flex items-center space-x-2 mt-2'>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type='button'
                    onClick={() => setSelectedScore(star)}
                    onMouseEnter={() => setHoveredScore(star)}
                    onMouseLeave={() => setHoveredScore(0)}
                    className='focus:outline-none transition-transform hover:scale-110'
                  >
                    <Star
                      className={`h-8 w-8 ${
                        star <= (hoveredScore || selectedScore)
                          ? 'fill-yellow-500 text-yellow-500'
                          : 'text-gray-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className='text-sm font-medium'>{t('commentOptional')}</label>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t('commentPlaceholder')}
                className='mt-2'
                rows={3}
              />
            </div>

            <Button
              onClick={handleSubmitRating}
              disabled={selectedScore === 0 || createRatingMutation.isPending}
              className='w-full bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 hover:from-purple-700 hover:via-violet-700 hover:to-indigo-700 text-white'
            >
              {createRatingMutation.isPending ? (
                <>
                  <Loader2 className='h-4 w-4 mr-2 animate-spin' />
                  {t('submitting')}
                </>
              ) : (
                t('submitRating')
              )}
            </Button>
          </div>
        )}

        {/* Already rated message */}
        {!isOwnProfile && hasRated && (
          <div className='p-4 bg-purple-50/50 dark:bg-purple-900/20 border border-purple-100 dark:border-purple-800/30 rounded-xl text-center'>
            <p className='text-sm text-muted-foreground'>
              {t('alreadyRated')}
            </p>
          </div>
        )}

        {/* Report profile button */}
        {!isOwnProfile && (
          <div className='flex justify-end'>
            <Button
              variant='outline'
              size='sm'
              onClick={() => setReportModalOpen(true)}
              disabled={hasReported}
              className='text-error hover:text-error hover:bg-red-50 dark:hover:bg-red-900/20 border-red-200 dark:border-red-800 disabled:opacity-50 disabled:cursor-not-allowed'
            >
              <AlertTriangle className='h-4 w-4 mr-2' />
              {hasReported ? t('alreadyReported') : t('reportProfile')}
            </Button>
          </div>
        )}

        {/* Ratings list */}
        {ratings.length === 0 ? (
          <div className='text-center py-8'>
            <div className='flex flex-col items-center space-y-4'>
              <div className='p-4 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-full'>
                <Star className='h-12 w-12 text-purple-600 dark:text-purple-400' />
              </div>
              <div>
                <h3 className='text-lg font-semibold text-foreground'>
                  {t('noRatings')}
                </h3>
                <p className='text-sm text-muted-foreground mt-1'>
                  {isOwnProfile
                    ? t('youHaveNoRatings')
                    : t('beFirstToRate')}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className='space-y-4'>
            <h3 className='text-sm font-semibold'>{t('reviews')}</h3>
            {ratings.map((rating) => (
              <div
                key={rating.id}
                className='p-4 bg-white/50 dark:bg-gray-800/50 border border-purple-100 dark:border-purple-800/30 rounded-xl space-y-3'
              >
                <div className='flex items-start justify-between'>
                  <div className='flex items-center space-x-3'>
                    <Avatar className='h-10 w-10'>
                      <AvatarImage
                        src={rating.raterProfilePictureUrl}
                        alt='Rater'
                      />
                      <AvatarFallback className='bg-profile-accent text-profile-accent-foreground'>
                        ?
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className='text-sm font-semibold'>
                        {rating.raterNickname || 'Anonymous'}
                      </p>
                      <div className='flex items-center space-x-1 mt-1'>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`h-4 w-4 ${
                              star <= rating.score
                                ? 'fill-yellow-500 text-yellow-500'
                                : 'text-gray-300'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className='text-xs text-muted-foreground'>
                    {new Date(rating.createdAt).toLocaleDateString()}
                  </span>
                </div>
                {rating.comment && (
                  <p className='text-sm text-foreground pl-13'>{rating.comment}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <ReportProfileModal
        open={reportModalOpen}
        onOpenChange={setReportModalOpen}
        reportedUserId={userId}
        reportedUserName={userNickname}
      />
    </Card>
  );
};
