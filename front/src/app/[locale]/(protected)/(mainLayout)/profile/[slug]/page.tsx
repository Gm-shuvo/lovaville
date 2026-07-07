'use client';

import { useChatManager } from '@/components/messaging/ChatManager';
import { AlbumAccessManager } from '@/components/profile/AlbumAccessManager';
import { InlineProfileCompletion } from '@/components/profile/InlineProfileCompletion';
import { ProfileFriends } from '@/components/profile/ProfileFriends';
import { ProfilePhotoUploadModal } from '@/components/profile/ProfilePhotoUploadModal';
import { ProfilePhotos } from '@/components/profile/ProfilePhotos';
import { ProfilePosts } from '@/components/profile/ProfilePosts';
import { ProfileRelationshipActions } from '@/components/profile/ProfileRelationshipActions';
import { ProfileSafety } from '@/components/profile/ProfileSafety';
import { IdentityVerification } from '@/components/profile/IdentityVerification';
import { PendingRelationshipTags } from '@/components/relationship-tag/PendingRelationshipTags';
import { RichText } from '@/components/social/RichText';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageModal } from '@/components/ui/image-modal';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { VerifiedBadge } from '@/components/ui/verified-badge';
import { useRelationshipTagApi } from '@/hooks/api';
import { useAccessRequests } from '@/hooks/api/usePhotoApi';
import { useUpdateProfile } from '@/hooks/api/useProfileApi';
import { useUserBySlug } from '@/hooks/api/useUserApi';
import { useCheckWinkExists, useSendWink, useDeleteWink } from '@/hooks/api/useWinkApi';
import { useMessagingPermissions } from '@/hooks/useMessagingPermissions';
import { LogCategory, logger } from '@/lib/logger';
import { useAuthStore } from '@/store/authStore';
import { FileInfoDto, ProfileResponseDto, UserRole } from '@app/common/client';
import {
  Calendar,
  CalendarDays,
  Camera,
  Clock,
  FileText,
  Heart,
  Image as ImageIcon,
  Lock,
  MapPin,
  MessageCircle,
  Search,
  Star,
  User,
  Users,
  Verified,
  Zap,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, useParams, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';

export default function ProfilePage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug as string;
  const { getUserId } = useAuthStore();
  const currentUserId = getUserId();

  const tVerification = useTranslations('profile.verification');

  useEffect(() => {
    const fromVerification = searchParams.get('from_verification');
    if (fromVerification === 'true') {
      toast.info(tVerification('processing.message'), {
        duration: 5000,
      });
      const url = new URL(window.location.href);
      url.searchParams.delete('from_verification');
      window.history.replaceState({}, '', url.pathname);
    }
  }, [searchParams, tVerification]);

  // Translation hooks
  const tHeader = useTranslations('profile.header');
  const tAbout = useTranslations('profile.about');
  const tPrivacy = useTranslations('profile.privacy');
  const tLookingFor = useTranslations('profile.lookingFor');
  const tRelationship = useTranslations('profile.relationshipStatus');
  const tTabs = useTranslations('profile.tabs');
  const tEvents = useTranslations('profile.events');
  const tGenderOptions = useTranslations('profileSetup.step3.genderIdentity.options');
  const tOrientationOptions = useTranslations('profileSetup.step3.sexualOrientation.options');
  const tRelationshipOptions = useTranslations('profileSetup.step3.relationshipStatus.options');
  const tLookingForOptions = useTranslations('profileSetup.step4.lookingFor.options');
  const tLibidoSettingsOptions = useTranslations('settings.identity.libidoLevel.options');

  // Modal states
  const [coverImageModal, setCoverImageModal] = useState(false);
  const [profileImageModal, setProfileImageModal] = useState(false);
  const [coverUploadModal, setCoverUploadModal] = useState(false);
  const [profileUploadModal, setProfileUploadModal] = useState(false);

  // Get user data by slug
  const {
    data: user,
    isLoading: userLoading,
    error: userError,
  } = useUserBySlug(slug);

  const profile = user?.profile;

  // Get approved relationship tag for the viewed user (to show partner nickname)
  const { useUserApprovedTag } = useRelationshipTagApi();
  const { data: approvedTag } = useUserApprovedTag(user?.id);

  // Get access requests (only for own profile)
  const { data: accessRequests } = useAccessRequests();
  const pendingAccessRequests = accessRequests?.filter((r: { status: string }) => r.status === 'PENDING') || [];

  // Chat manager
  const { openChat } = useChatManager();

  // Check if this is the current user's profile
  const isOwnProfile = user?.id === currentUserId;

  // Wink hooks (only for other profiles)
  const { data: winkCheck } = useCheckWinkExists(!isOwnProfile ? user?.id : undefined);
  const sendWinkMutation = useSendWink();
  const deleteWinkMutation = useDeleteWink();

  // Messaging permissions (only for other profiles)
  const { canMessage, reason: messagingReason } = useMessagingPermissions(!isOwnProfile && user?.id ? user.id : '');

  // Profile update mutation (only for own profile)
  // const { data: myProfile } = useMyProfile();
  const updateProfileMutation = useUpdateProfile();

  // Handle upload success
  const handleCoverUploadSuccess = async (fileInfo: FileInfoDto) => {
    if (!isOwnProfile) return;

    try {
      await updateProfileMutation.mutateAsync({
        coverPictureUrl: fileInfo.url,
      });
    } catch (error) {
      logger.error(LogCategory.USER, 'Failed to update cover photo', error);
    }
  };

  const handleProfileUploadSuccess = async (fileInfo: FileInfoDto) => {
    if (!isOwnProfile) return;

    try {
      await updateProfileMutation.mutateAsync({
        profilePictureUrl: fileInfo.url,
      });
    } catch (error) {
      logger.error(LogCategory.USER, 'Failed to update profile photo', error);
    }
  };

  // Handle wink actions
  const handleSendWink = async () => {
    if (!user?.id) return;

    try {
      await sendWinkMutation.mutateAsync(user.id);
    } catch (error) {
      logger.error(LogCategory.USER, 'Failed to send wink', error);
    }
  };

  const handleDeleteWink = async () => {
    if (!winkCheck?.wink?.id) return;

    try {
      await deleteWinkMutation.mutateAsync(winkCheck.wink.id);
    } catch (error) {
      logger.error(LogCategory.USER, 'Failed to delete wink', error);
    }
  };

  // Use age from backend (calculated based on privacy settings)
  const userAge = user?.age ?? null;

  // Helper functions to format profile fields
  const getGenderIdentityDisplay = (genderIdentity: string) => {
    const keyMap: Record<string, string> = {
      MAN: 'man',
      WOMAN: 'woman',
      TRANS_MAN: 'transMan',
      TRANS_WOMAN: 'transWoman',
      NON_BINARY: 'nonBinary',
      GENDERFLUID: 'genderfluid',
      AGENDER: 'agender',
      GENDERQUEER: 'genderqueer',
      TRAV_MALE_CROSS_DRESSER: 'trav',
    };
    const key = keyMap[genderIdentity];
    return key ? tGenderOptions(key) : genderIdentity;
  };

  const getSexualOrientationDisplay = (orientation: string) => {
    const keyMap: Record<string, string> = {
      STRAIGHT: 'straight',
      GAY: 'gay',
      LESBIAN: 'lesbian',
      BISEXUAL: 'bisexual',
      PANSEXUAL: 'pansexual',
      QUEER: 'queer',
      DEMISEXUAL: 'demisexual',
      ASEXUAL: 'asexual',
    };
    const key = keyMap[orientation];
    return key ? tOrientationOptions(key) : orientation;
  };

  const getRelationshipStatusDisplay = (status: string) => {
    const keyMap: Record<string, string> = {
      SINGLE: 'single',
      COUPLE_MARRIED: 'coupleMarried',
      OPEN_RELATIONSHIP: 'openRelationship',
      POLYAMOROUS: 'polyamorous',
    };
    const key = keyMap[status];
    return key ? tRelationshipOptions(key) : status;
  };

  const getLookingForDisplay = (lookingFor: string[]) => {
    const keyMap: Record<string, string> = {
      DONT_KNOW_EXPLORING: 'dontKnow',
      LOVER_LONG_TERM_RELATIONSHIP: 'loverLongTerm',
      EXPLORING_OPTIONS: 'exploring',
      ONE_NIGHT_STAND: 'oneNight',
      SWINGERS: 'swingers',
      ADVENTURE_PARTNERS: 'adventure',
      ACTIVITY_HOBBY_PARTNERS: 'hobby',
      CASUAL_DATING: 'casualDating',
      FRIENDS: 'friends',
      FRIENDS_WITH_BENEFITS: 'friendsBenefits',
      KINKY_GAMES_BDSM: 'kinky',
      NETWORKING: 'networking',
      OPEN_RELATIONSHIP: 'openRelationship',
      POLYAMOROUS_CONNECTIONS: 'polyamorous',
      SOCIAL_EVENTS: 'socialEvents',
      TRAVEL_COMPANIONS: 'travel',
      PREFER_NOT_TO_SAY: 'preferNotSay',
    };
    return lookingFor.map(item => {
      const key = keyMap[item];
      return key ? tLookingForOptions(key) : item;
    });
  };

  const getLibidoLevelDisplay = (libidoLevel: string) => {
    const keyMap: Record<string, string> = {
      ASEXUAL_HUMAN: 'asexual',
      VERY_LOW_PANDA: 'veryLowPanda',
      LOW_SLOTH: 'lowSloth',
      MILD_BARN_OWL: 'mildBarnOwl',
      MODERATE_GOAT: 'moderateGoat',
      HIGH_WHITE_TAILED_DEER: 'highDeer',
      VERY_HIGH_BOTTLENOSE_DOLPHIN: 'veryHighDolphin',
      DEATH_DRIVE_ANTECHINUS: 'deathDrive',
    };
    const key = keyMap[libidoLevel];
    return key ? tLibidoSettingsOptions(key) : libidoLevel;
  };

  // Calculate profile completeness percentage
  const calculateProfileCompleteness = (
    profile: ProfileResponseDto | undefined,
  ) => {
    if (!profile) return 0;

    const fields = [
      profile.bio,
      profile.profilePictureUrl,
      profile.coverPictureUrl,
      profile.location,
      profile.genderIdentity,
      profile.sexualOrientation,
      profile.relationshipStatus,
      profile.lookingFor && profile.lookingFor.length > 0,
      profile.libidoLevel,
    ];

    const completedFields = fields.filter(
      field => field !== null && field !== undefined && field !== '',
    ).length;

    return Math.round((completedFields / fields.length) * 100);
  };

  // Show loading state
  if (userLoading) {
    return (
      <div className='min-h-screen bg-gradient'>
        <div className='container mx-auto px-4 py-6 max-w-4xl'>
          <div className='space-y-6'>
            {/* Cover + Profile skeleton */}
            <Card className='overflow-hidden bg-gradient-card border-border/40 shadow-lg rounded-3xl'>
              <div className='h-40 sm:h-48 bg-muted animate-pulse'></div>
              <CardContent className='p-4 sm:p-6 pt-8 sm:pt-10'>
                <div className='flex flex-col sm:flex-row sm:items-start sm:space-x-6 -mt-12 sm:-mt-16'>
                  <div className='h-20 w-20 sm:h-24 sm:w-24 bg-muted animate-pulse rounded-full ring-4 ring-background mb-4 sm:mb-0'></div>
                  <div className='flex-1 pt-4 sm:pt-0 space-y-3'>
                    <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
                      <div>
                        <div className='h-6 sm:h-8 w-48 bg-muted animate-pulse rounded mb-2'></div>
                        <div className='h-4 w-32 bg-muted animate-pulse rounded'></div>
                      </div>
                      <div className='flex space-x-2'>
                        <div className='h-8 w-20 bg-muted animate-pulse rounded'></div>
                        <div className='h-8 w-8 bg-muted animate-pulse rounded'></div>
                      </div>
                    </div>
                    <div className='flex space-x-4'>
                      <div className='h-4 w-16 bg-muted animate-pulse rounded'></div>
                      <div className='h-4 w-16 bg-muted animate-pulse rounded'></div>
                      <div className='h-4 w-16 bg-muted animate-pulse rounded'></div>
                    </div>
                    <div className='flex space-x-6'>
                      <div className='text-center'>
                        <div className='h-6 w-8 bg-muted animate-pulse rounded mx-auto mb-1'></div>
                        <div className='h-3 w-12 bg-muted animate-pulse rounded'></div>
                      </div>
                      <div className='text-center'>
                        <div className='h-6 w-8 bg-muted animate-pulse rounded mx-auto mb-1'></div>
                        <div className='h-3 w-12 bg-muted animate-pulse rounded'></div>
                      </div>
                      <div className='text-center'>
                        <div className='h-6 w-8 bg-muted animate-pulse rounded mx-auto mb-1'></div>
                        <div className='h-3 w-12 bg-muted animate-pulse rounded'></div>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Relationship Actions Skeleton */}
                <div className='mt-6 pt-4 border-t border-border/40 space-y-4'>
                  <div className='flex flex-col sm:flex-row gap-3'>
                    <div className='h-11 w-32 bg-muted animate-pulse rounded-xl'></div>
                    <div className='h-11 w-24 bg-muted animate-pulse rounded-xl'></div>
                    <div className='h-11 w-11 bg-muted animate-pulse rounded-xl'></div>
                  </div>
                  <div className='bg-profile-stats rounded-2xl p-4'>
                    <div className='h-4 w-48 bg-muted animate-pulse rounded'></div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Content skeleton */}
            <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
              <div className='lg:col-span-2 space-y-6'>
                <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
                  <CardContent className='p-6 space-y-4'>
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div
                        key={i}
                        className='h-4 bg-muted animate-pulse rounded'
                      ></div>
                    ))}
                  </CardContent>
                </Card>
              </div>
              <div className='space-y-6'>
                <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
                  <CardContent className='p-6 space-y-4'>
                    {Array.from({ length: 4 }).map((_, i) => (
                      <div
                        key={i}
                        className='h-4 bg-muted animate-pulse rounded'
                      ></div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Handle user not found
  if (userError || !user) {
    notFound();
  }

  const isProfileVisible = true;

  const userInitials = user.nickname
    ? user.nickname.charAt(0).toUpperCase()
    : user.email?.charAt(0).toUpperCase() || '?';
  const userName = user.nickname || user.email?.split('@')[0] || 'Unknown';

  return (
    <div className='min-h-screen bg-gradient'>
      <div className='container mx-auto px-4 py-8 max-w-7xl'>
        <div className='space-y-8'>
          {/* Profile Header */}
          <Card className='overflow-hidden bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl border-purple-300/50 dark:border-purple-700/50 shadow-2xl shadow-purple-500/10 dark:shadow-purple-900/30 rounded-3xl pt-0'>
            {/* Cover Photo Area */}
            <div className='h-48 sm:h-64 md:h-72 bg-gradient-to-br from-purple-600 via-violet-500 to-indigo-500 relative group'>
              {profile?.coverPictureUrl ? (
                <>
                  <div
                    className='cursor-pointer h-full'
                    onClick={() => setCoverImageModal(true)}
                  >
                    <Image
                      src={profile.coverPictureUrl}
                      alt={`${userName} cover`}
                      className='object-cover transition-transform duration-300 group-hover:scale-105'
                      fill
                      priority
                    />
                    <div className='absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center'>
                      <div className='opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-white'>
                        <Camera className='h-6 w-6 mx-auto mb-1' />
                        <p className='text-xs font-medium'>{tHeader('viewFullSize')}</p>
                      </div>
                    </div>
                  </div>
                  {/* Edit button (only for own profile) */}
                  {isOwnProfile && (
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        setCoverUploadModal(true);
                      }}
                      className='absolute top-4 right-4 p-2 rounded-full bg-black/50 hover:bg-black/70 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10'
                      title={tHeader('changeCoverPhoto')}
                    >
                      <Camera className='w-5 h-5' />
                    </button>
                  )}
                </>
              ) : (
                <div className='absolute inset-0 flex items-center justify-center'>
                  <div
                    className={`text-center text-white/60 ${isOwnProfile ? 'cursor-pointer hover:text-white/80 transition-colors' : ''}`}
                    onClick={() => isOwnProfile && setCoverUploadModal(true)}
                  >
                    <Camera className='h-8 w-8 mx-auto mb-2' />
                    <p className='text-xs'>
                      {isOwnProfile
                        ? tHeader('clickToAddCover')
                        : tHeader('noCoverPhoto')}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Info */}
            <CardContent className='p-6 sm:p-8 pt-10 sm:pt-12'>
              <div className='flex flex-col sm:flex-row sm:items-start sm:space-x-8 -mt-16 sm:-mt-20 relative'>
                {/* Profile Picture */}
                <div className='flex-shrink-0 mb-6 sm:mb-0 relative z-10'>
                  <div
                    className='relative group cursor-pointer'
                    onClick={() => {
                      if (profile?.profilePictureUrl) {
                        setProfileImageModal(true);
                      } else if (isOwnProfile) {
                        setProfileUploadModal(true);
                      }
                    }}
                  >
                    <Avatar className='h-28 w-28 sm:h-32 sm:w-32 md:h-36 md:w-36 ring-4 ring-white/90 dark:ring-gray-800/90 shadow-2xl shadow-purple-500/20 transition-all duration-300 group-hover:scale-105 group-hover:shadow-purple-500/30'>
                      <AvatarImage
                        src={profile?.profilePictureUrl}
                        alt={userName}
                        className='object-cover'
                      />
                      <AvatarFallback className='text-2xl sm:text-3xl md:text-4xl font-bold bg-gradient-to-br from-purple-600 to-indigo-600 text-white'>
                        {userInitials}
                      </AvatarFallback>
                    </Avatar>
                    {profile?.profilePictureUrl ? (
                      <div className='absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/20 transition-colors duration-300 flex items-center justify-center'>
                        <Camera className='h-5 w-5 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300' />
                      </div>
                    ) : isOwnProfile ? (
                      <div className='absolute inset-0 rounded-full bg-black/20 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center'>
                        <div className='text-white text-center'>
                          <Camera className='h-4 w-4 mx-auto mb-1 opacity-70 group-hover:opacity-100 transition-opacity' />
                          <p className='text-xs opacity-70 group-hover:opacity-100 transition-opacity'>
                            {tHeader('addPhoto')}
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* User Details */}
                <div className='flex-1 pt-6 sm:pt-2'>
                  <div className='flex flex-col space-y-5'>
                    <div>
                      <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
                        <div>
                          <div className='flex items-center gap-3 mb-2'>
                            <h1 className='text-2xl sm:text-3xl md:text-4xl font-bold !text-purple-800 dark:!text-purple-300'>
                              {userName}
                            </h1>
                            {user.roles.includes(UserRole.ADMIN) && (
                              <Verified className='h-5 w-5 text-purple-600 dark:text-purple-400' />
                            )}
                            <VerifiedBadge
                              verified={(user as { identityVerified?: boolean }).identityVerified ?? false}
                              size='md'
                            />
                          </div>
                        </div>

                        {/* Quick Action Buttons */}
                        {!isOwnProfile && (
                          <div className='flex items-center gap-3 flex-shrink-0'>
                            {canMessage ? (
                              <Button
                                size='sm'
                                className='bg-gradient-to-r from-purple-600 via-purple-500 to-violet-600 hover:from-purple-700 hover:via-purple-600 hover:to-violet-700 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 transition-all duration-300 hover:scale-105 rounded-xl font-semibold px-4 py-2.5 border-0'
                                onClick={() =>
                                  openChat(
                                    user.id,
                                    user.fullName || user.nickname || user.slug,
                                    profile?.profilePictureUrl,
                                  )
                                }
                              >
                                <MessageCircle className='h-4 w-4 mr-2' />
                                {tHeader('message')}
                              </Button>
                            ) : messagingReason ? (
                              <Button
                                size='sm'
                                className='bg-gradient-to-r from-gray-400 to-gray-500 text-white shadow-lg opacity-50 cursor-not-allowed rounded-xl font-semibold px-4 py-2.5 border-0'
                                disabled
                                title={messagingReason}
                              >
                                <MessageCircle className='h-4 w-4 mr-2' />
                                {tHeader('message')}
                              </Button>
                            ) : null}
                            {winkCheck?.exists ? (
                              <Button
                                size='sm'
                                className='bg-gradient-to-r from-purple-600 via-purple-500 to-violet-600 hover:from-purple-700 hover:via-purple-600 hover:to-violet-700 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 transition-all duration-300 hover:scale-105 rounded-xl font-semibold px-4 py-2.5 border-0'
                                onClick={handleDeleteWink}
                                disabled={deleteWinkMutation.isPending}
                              >
                                <Heart className='h-4 w-4 mr-2 fill-current' />
                                {tHeader('winkSent')}
                              </Button>
                            ) : (
                              <Button
                                size='sm'
                                className='bg-gradient-to-r from-purple-600 via-purple-500 to-violet-600 hover:from-purple-700 hover:via-purple-600 hover:to-violet-700 text-white shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 transition-all duration-300 hover:scale-105 rounded-xl font-semibold px-4 py-2.5 border-0'
                                onClick={handleSendWink}
                                disabled={sendWinkMutation.isPending}
                              >
                                <Heart className='h-4 w-4 mr-2' />
                                {tHeader('sendWink')}
                              </Button>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Profile Information Pills */}
                      <div className='mt-5 flex flex-wrap gap-2.5'>
                        {/* Age */}
                        {userAge && (
                          <div className='group relative bg-gradient-to-r from-purple-100 to-violet-100 dark:from-purple-900/30 dark:to-violet-900/30 rounded-xl px-4 py-2 border border-purple-300/50 dark:border-purple-700/50 shadow-sm hover:shadow-md transition-all duration-300 hover:scale-105'>
                            <div className='flex items-center space-x-2'>
                              <Calendar className='h-4 w-4 text-purple-600 dark:text-purple-400' />
                              <span className='text-sm font-semibold text-purple-800 dark:text-purple-200'>{tHeader('yearsOld', { age: userAge })}</span>
                            </div>
                          </div>
                        )}

                        {/* Location */}
                        {profile?.location && profile.showLocation && (
                          <div className='group relative bg-gradient-to-r from-purple-100 to-violet-100 dark:from-purple-900/30 dark:to-violet-900/30 rounded-xl px-4 py-2 border border-purple-300/50 dark:border-purple-700/50 shadow-sm hover:shadow-md transition-all duration-300 hover:scale-105'>
                            <div className='flex items-center space-x-2'>
                              <MapPin className='h-4 w-4 text-purple-600 dark:text-purple-400' />
                              <span className='text-sm font-semibold text-purple-800 dark:text-purple-200'>{profile.location}</span>
                            </div>
                          </div>
                        )}

                        {/* Gender Identity */}
                        {profile?.genderIdentity && profile.showGenderIdentity && (
                          <div className='group relative bg-gradient-to-r from-purple-100 to-violet-100 dark:from-purple-900/30 dark:to-violet-900/30 rounded-xl px-4 py-2 border border-purple-300/50 dark:border-purple-700/50 shadow-sm hover:shadow-md transition-all duration-300 hover:scale-105'>
                            <div className='flex items-center space-x-2'>
                              <User className='h-4 w-4 text-purple-600 dark:text-purple-400' />
                              <span className='text-sm font-semibold text-purple-800 dark:text-purple-200'>{getGenderIdentityDisplay(profile.genderIdentity)}</span>
                            </div>
                          </div>
                        )}

                        {/* Sexual Orientation */}
                        {profile?.sexualOrientation && profile.showSexualOrientation && (
                          <div className='group relative bg-gradient-to-r from-purple-100 to-violet-100 dark:from-purple-900/30 dark:to-violet-900/30 rounded-xl px-4 py-2 border border-purple-300/50 dark:border-purple-700/50 shadow-sm hover:shadow-md transition-all duration-300 hover:scale-105'>
                            <div className='flex items-center space-x-2'>
                              <Heart className='h-4 w-4 text-purple-600 dark:text-purple-400' />
                              <span className='text-sm font-semibold text-purple-800 dark:text-purple-200'>{getSexualOrientationDisplay(profile.sexualOrientation)}</span>
                            </div>
                          </div>
                        )}

                        {/* Libido Level */}
                        {profile?.libidoLevel && profile.showLibidoLevel && (
                          <div className='group relative bg-gradient-to-r from-purple-100 to-violet-100 dark:from-purple-900/30 dark:to-violet-900/30 rounded-xl px-4 py-2 border border-purple-300/50 dark:border-purple-700/50 shadow-sm hover:shadow-md transition-all duration-300 hover:scale-105'>
                            <div className='flex items-center space-x-2'>
                              <Zap className='h-4 w-4 text-purple-600 dark:text-purple-400' />
                              <span className='text-sm font-semibold text-purple-800 dark:text-purple-200'>{getLibidoLevelDisplay(profile.libidoLevel)}</span>
                            </div>
                          </div>
                        )}

                        {/* Relationship Status */}
                        {profile?.relationshipStatus && profile.showRelationshipStatus && (
                          <div className='group relative bg-gradient-to-r from-purple-100 to-violet-100 dark:from-purple-900/30 dark:to-violet-900/30 rounded-xl px-4 py-2 border border-purple-300/50 dark:border-purple-700/50 shadow-sm hover:shadow-md transition-all duration-300 hover:scale-105'>
                            <div className='flex items-center space-x-2'>
                              <Users className='h-4 w-4 text-purple-600 dark:text-purple-400' />
                              <div className='flex items-center space-x-1.5'>
                                <span className='text-sm font-semibold text-purple-800 dark:text-purple-200'>
                                  {getRelationshipStatusDisplay(profile.relationshipStatus)}
                                </span>
                                {approvedTag?.partner && (
                                  <span className='text-sm text-pink-600 dark:text-pink-400 font-medium'>
                                    {tRelationship('with')}{' '}
                                    <Link
                                      href={`/profile/${approvedTag.partner.slug}`}
                                      className='hover:underline transition-all'
                                    >
                                      {approvedTag.partner.nickname}
                                    </Link>
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Relationship Actions */}
              {!isOwnProfile && (
                <div className='mt-6 pt-4 border-t border-border/40'>
                  <ProfileRelationshipActions
                    userId={user.id}
                    userName={userName}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Profile Completion for Own Profile */}
          {isOwnProfile &&
            !(!!profile && calculateProfileCompleteness(profile) >= 80) && (
              <InlineProfileCompletion
                hasProfile={!!profile}
                profileCompleteness={calculateProfileCompleteness(profile)}
                profile={profile}
              />
            )}

          {/* Identity Verification */}
          <IdentityVerification
            isOwnProfile={isOwnProfile}
            identityVerified={(user as { identityVerified?: boolean }).identityVerified ?? false}
            userCreatedAt={user?.createdAt}
          />

          {/* Bio Section */}
          {isProfileVisible && profile?.bio && (
            <Card className='bg-gradient-card border-purple-200/40 dark:border-border/40 shadow-sm rounded-2xl'>
              <CardHeader>
                <CardTitle className='text-xl font-bold flex items-center justify-between'>
                  <div className='flex items-center space-x-2'>
                    <User className='h-5 w-5 text-purple-600 dark:text-purple-400' />
                    <span className='!text-purple-700 dark:!text-purple-300'>{tAbout('title')}</span>
                  </div>
                  {isOwnProfile && !user?.identityVerified && (
                    <span className='text-xs font-normal bg-blue-500/20 text-blue-600 dark:text-blue-400 px-3 py-1 rounded-full flex items-center gap-1'>
                      <Lock className='h-3 w-3' />
                      {tAbout('hiddenUntilVerified')}
                    </span>
                  )}
                  {isOwnProfile &&
                    profile.bioApprovalStatus === 'PENDING' &&
                    profile.pendingBio && (
                      <span className='text-xs font-normal bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 px-3 py-1 rounded-full flex items-center gap-1'>
                        <Clock className='h-3 w-3' />
                        {tAbout('pendingApproval')}
                      </span>
                    )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RichText
                  text={profile.bio}
                  className='text-foreground leading-relaxed'
                  maxLength={300}
                  showSeeMore={true}
                  preserveWhitespace={true}
                />
              </CardContent>
            </Card>
          )}

          {/* Relationship Tag Requests - Only show on own profile */}
          {isOwnProfile && <PendingRelationshipTags />}

          {/* Privacy Notice */}
          {!isProfileVisible && (
            <Card className='bg-gradient-card border-border/40 shadow-sm rounded-2xl'>
              <CardContent className='p-8 text-center'>
                <div className='flex flex-col items-center space-y-4'>
                  <div className='p-4 bg-warning/10 rounded-full'>
                    <Lock className='h-12 w-12 text-warning' />
                  </div>
                  <div>
                    <h3 className='text-xl font-bold text-foreground'>
                      {tPrivacy('privateProfile')}
                    </h3>
                    <p className='text-muted-foreground mt-2 max-w-sm'>
                      {tPrivacy('privateDescription')}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Main Content with Tabs */}
          <div className='grid grid-cols-1 lg:grid-cols-3 gap-8'>
            {/* Left Column - Tabs Content */}
            <div className='lg:col-span-2'>
              <Tabs defaultValue='posts' className='w-full'>
                {/* Scrollable tabs on mobile, full width on desktop */}
                <div className='w-full overflow-x-auto scrollbar-hide mb-8'>
                  <TabsList className='w-full sm:w-auto inline-flex min-w-full sm:min-w-0 justify-start sm:justify-center bg-gradient-to-r from-purple-100/80 via-violet-100/80 to-indigo-100/80 dark:from-purple-900/30 dark:via-violet-900/30 dark:to-indigo-900/30 p-1.5 rounded-2xl border border-purple-200/50 dark:border-purple-800/50 shadow-md'>
                    <TabsTrigger
                      value='posts'
                      className='flex items-center gap-2 flex-shrink-0 rounded-xl px-4 py-2.5 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-violet-600 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-purple-500/30 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-white/50 dark:hover:bg-gray-700/50 transition-all duration-300 font-medium'
                    >
                      <FileText className='h-4 w-4' />
                      <span className='text-sm'>{tTabs('posts')}</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value='photos'
                      className='flex items-center gap-2 flex-shrink-0 rounded-xl px-4 py-2.5 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-violet-600 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-purple-500/30 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-white/50 dark:hover:bg-gray-700/50 transition-all duration-300 font-medium'
                    >
                      <ImageIcon className='h-4 w-4' />
                      <span className='text-sm'>{tTabs('photos')}</span>
                      {isOwnProfile && pendingAccessRequests.length > 0 && (
                        <span className='ml-1 bg-white/90 dark:bg-gray-800 text-purple-700 dark:text-purple-300 text-xs font-bold px-2 py-0.5 rounded-full'>
                          {pendingAccessRequests.length}
                        </span>
                      )}
                    </TabsTrigger>
                    <TabsTrigger
                      value='connections'
                      className='flex items-center gap-2 flex-shrink-0 rounded-xl px-4 py-2.5 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-violet-600 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-purple-500/30 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-white/50 dark:hover:bg-gray-700/50 transition-all duration-300 font-medium'
                    >
                      <Users className='h-4 w-4' />
                      <span className='text-sm'>{tTabs('connections')}</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value='safety'
                      className='flex items-center gap-2 flex-shrink-0 rounded-xl px-4 py-2.5 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-violet-600 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-purple-500/30 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-white/50 dark:hover:bg-gray-700/50 transition-all duration-300 font-medium'
                    >
                      <Star className='h-4 w-4' />
                      <span className='text-sm'>{tTabs('safety')}</span>
                    </TabsTrigger>
                    <TabsTrigger
                      value='events'
                      className='flex items-center gap-2 flex-shrink-0 rounded-xl px-4 py-2.5 data-[state=active]:bg-gradient-to-r data-[state=active]:from-purple-600 data-[state=active]:to-violet-600 data-[state=active]:text-white data-[state=active]:shadow-lg data-[state=active]:shadow-purple-500/30 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-white/50 dark:hover:bg-gray-700/50 transition-all duration-300 font-medium'
                    >
                      <CalendarDays className='h-4 w-4' />
                      <span className='text-sm'>{tTabs('events')}</span>
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value='posts'>
                  <ProfilePosts
                    userId={user.id}
                    isOwnProfile={isOwnProfile}
                    isProfileVisible={isProfileVisible}
                  />
                </TabsContent>

                <TabsContent value='photos'>
                  <div className='space-y-6'>
                    <ProfilePhotos userId={user.id} isOwnProfile={isOwnProfile} />
                    {isOwnProfile && <AlbumAccessManager />}
                  </div>
                </TabsContent>

                <TabsContent value='connections'>
                  <ProfileFriends
                    userId={user.id}
                    isOwnProfile={isOwnProfile}
                  />
                </TabsContent>

                <TabsContent value='safety'>
                  <ProfileSafety
                    userId={user.id}
                    isOwnProfile={isOwnProfile}
                    userNickname={user.nickname}
                  />
                </TabsContent>

                <TabsContent value='events'>
                  <Card className='bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-purple-200/50 dark:border-purple-800/50 shadow-sm rounded-2xl'>
                    <CardHeader>
                      <CardTitle className='text-xl font-bold'>
                        <span className='!text-purple-700 dark:!text-purple-300'>{tEvents('title')}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className='p-8 text-center'>
                      <div className='flex flex-col items-center space-y-4'>
                        <div className='p-4 bg-gradient-to-br from-purple-100 to-indigo-100 dark:from-purple-900/30 dark:to-indigo-900/30 rounded-full'>
                          <CalendarDays className='h-12 w-12 text-purple-600 dark:text-purple-400' />
                        </div>
                        <div>
                          <h3 className='text-lg font-semibold text-foreground'>
                            {tEvents('title')}
                          </h3>
                          <p className='text-sm text-muted-foreground mt-1'>
                            {tEvents('comingSoon')}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>

            {/* Right Column - Additional Info */}
            <div className='space-y-4 sm:space-y-6'>
              {/* Looking For */}
              {isProfileVisible &&
                profile?.lookingFor &&
                profile.lookingFor.length > 0 &&
                profile.showLookingFor && (
                  <Card className='bg-gradient-card border-purple-200/40 dark:border-border/40 shadow-sm rounded-2xl'>
                    <CardHeader className='pb-3'>
                      <CardTitle className='text-base sm:text-lg font-bold flex items-center space-x-2'>
                        <Search className='h-4 w-4 sm:h-5 sm:w-5 text-purple-600 dark:text-purple-400' />
                        <span className='!text-purple-700 dark:!text-purple-300'>{tLookingFor('title')}</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className='flex flex-wrap gap-2'>
                        {getLookingForDisplay(profile.lookingFor).map(
                          (item, index) => (
                            <span
                              key={index}
                              className='inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-profile-stats text-foreground border border-border/30'
                            >
                              {item}
                            </span>
                          ),
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
            </div>
          </div>
        </div>

        {/* Image Modals */}
        {profile?.coverPictureUrl && (
          <ImageModal
            src={profile.coverPictureUrl}
            alt={`${userName} cover photo`}
            isOpen={coverImageModal}
            onClose={() => setCoverImageModal(false)}
          />
        )}

        {profile?.profilePictureUrl && (
          <ImageModal
            src={profile.profilePictureUrl}
            alt={`${userName} profile photo`}
            isOpen={profileImageModal}
            onClose={() => setProfileImageModal(false)}
          />
        )}

        {/* Upload Modals */}
        {isOwnProfile && (
          <>
            <ProfilePhotoUploadModal
              isOpen={coverUploadModal}
              onClose={() => setCoverUploadModal(false)}
              onUploadSuccess={handleCoverUploadSuccess}
              type='cover'
              currentImageUrl={profile?.coverPictureUrl}
            />

            <ProfilePhotoUploadModal
              isOpen={profileUploadModal}
              onClose={() => setProfileUploadModal(false)}
              onUploadSuccess={handleProfileUploadSuccess}
              type='profile'
              currentImageUrl={profile?.profilePictureUrl}
            />
          </>
        )}
      </div>
    </div>
  );
}
