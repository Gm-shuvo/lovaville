'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { useAdminApi, useAdminUserDetail } from '@/hooks/api/useAdminApi';
import { LogCategory, logger } from '@/lib/logger';
import { UserStatus } from '@app/common/enums/user-status.enum';
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Clock,
  Eye,
  EyeOff,
  Heart,
  Mail,
  MapPin,
  Phone,
  Search,
  Shield,
  User,
  UserCheck,
  UserX,
  Users,
  Verified,
  XCircle,
  Zap
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

export default function AdminUserProfilePage() {
  const params = useParams();
  const userId = params.slug as string;

  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectDialog, setShowRejectDialog] = useState(false);

  // Get user detail data
  const {
    data: userDetail,
    isLoading,
    error,
    refetch
  } = useAdminUserDetail(userId);

  const { approveUser, rejectUser, isApproving, isRejecting } = useAdminApi();

  const user = userDetail;
  const profile = userDetail?.profile;
  const socialStats = userDetail ? {
    friendsCount: userDetail.friendsCount,
    postsCount: userDetail.postsCount,
    commentsCount: userDetail.commentsCount,
    likesGivenCount: userDetail.reactionsCount,
  } : undefined;

  // Calculate user's age if date of birth is available
  const userAge = useMemo(() => {
    if (!user?.dateOfBirth) return null;
    const today = new Date();
    const birthDate = new Date(user.dateOfBirth);
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      return age - 1;
    }
    return age;
  }, [user?.dateOfBirth]);

  const handleApprove = async () => {
    if (!user) return;

    try {
      await approveUser.mutateAsync({
        userId: user.id,
        adminNotes: adminNotes || undefined,
      });
      setAdminNotes('');
      refetch();
      toast.success('User approved successfully');
    } catch (error) {
      logger.error(LogCategory.ADMIN, 'Failed to approve user', error);
    }
  };

  const handleReject = async () => {
    if (!user || !rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    try {
      await rejectUser.mutateAsync({
        userId: user.id,
        rejectionReason: rejectionReason.trim(),
        adminNotes: adminNotes || undefined,
      });
      setAdminNotes('');
      setRejectionReason('');
      setShowRejectDialog(false);
      refetch();
      toast.success('User rejected successfully');
    } catch (error) {
      logger.error(LogCategory.ADMIN, 'Failed to reject user', error);
    }
  };

  const getStatusBadge = (status: UserStatus) => {
    switch (status) {
      case UserStatus.ACTIVE:
        return <Badge className="bg-success/20 text-success border-success/30"><CheckCircle className="w-3 h-3 mr-1" />Active</Badge>;
      case UserStatus.PENDING:
        return <Badge variant="secondary" className="text-warning"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case UserStatus.BLOCKED:
        return <Badge variant="destructive"><UserX className="w-3 h-3 mr-1" />Blocked</Badge>;
      case UserStatus.SUSPENDED:
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Suspended</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Helper functions to format profile fields
  const getGenderIdentityDisplay = (genderIdentity: string) => {
    const genderMap: Record<string, string> = {
      'MAN': 'Man',
      'WOMAN': 'Woman',
      'TRANS_MAN': 'Trans man',
      'TRANS_WOMAN': 'Trans woman',
      'NON_BINARY': 'Non-binary',
      'GENDERFLUID': 'Genderfluid',
      'AGENDER': 'Agender',
      'GENDERQUEER': 'Genderqueer',
      'TRAV_MALE_CROSS_DRESSER': 'Trav (Male Cross-Dresser)',
    };
    return genderMap[genderIdentity] || genderIdentity;
  };

  const getSexualOrientationDisplay = (orientation: string) => {
    const orientationMap: Record<string, string> = {
      'STRAIGHT': '💑 Straight',
      'GAY': '🏳️‍🌈 Gay',
      'LESBIAN': '👩‍❤️‍👩 Lesbian',
      'BISEXUAL': '💜 Bisexual',
      'PANSEXUAL': '💛 Pansexual',
      'QUEER': '🌈 Queer',
      'DEMISEXUAL': '🖤 Demisexual',
      'ASEXUAL': '🤍 Asexual',
    };
    return orientationMap[orientation] || orientation;
  };

  const getRelationshipStatusDisplay = (status: string) => {
    const statusMap: Record<string, string> = {
      'SINGLE': '💙 Single',
      'COUPLE_MARRIED': '💍 Couple / Married',
      'OPEN_RELATIONSHIP': '💕 Open Relationship',
      'POLYAMOROUS': '💖 Polyamorous',
    };
    return statusMap[status] || status;
  };

  const getLookingForDisplay = (lookingFor: string[]) => {
    const lookingForMap: Record<string, string> = {
      'DONT_KNOW_EXPLORING': "🤷 I don't know - exploring",
      'LOVER_LONG_TERM_RELATIONSHIP': '💕 Long-term relationship',
      'EXPLORING_OPTIONS': '🔍 Exploring options',
      'ONE_NIGHT_STAND': '🌙 One night stand',
      'SWINGERS': '🔄 Swingers',
      'ADVENTURE_PARTNERS': '🏔️ Adventure partners',
      'ACTIVITY_HOBBY_PARTNERS': '🎨 Activity partners',
      'CASUAL_DATING': '☕ Casual dating',
      'FRIENDS': '👫 Friends',
      'FRIENDS_WITH_BENEFITS': '😉 Friends with benefits',
      'KINKY_GAMES_BDSM': '🔗 Kinky games / BDSM',
      'NETWORKING': '🤝 Networking',
      'OPEN_RELATIONSHIP': '💕 Open relationship',
      'POLYAMOROUS_CONNECTIONS': '💖 Polyamorous connections',
      'SOCIAL_EVENTS': '🎉 Social events',
      'TRAVEL_COMPANIONS': '✈️ Travel companions',
      'PREFER_NOT_TO_SAY': '🤐 Prefer not to say',
    };
    return lookingFor.map(item => lookingForMap[item] || item);
  };

  const getLibidoLevelDisplay = (libidoLevel: string) => {
    const libidoMap: Record<string, string> = {
      'ASEXUAL_HUMAN': '🚫 Asexual',
      'VERY_LOW_PANDA': '🐼 Very Low (Panda)',
      'LOW_SLOTH': '🦥 Low (Sloth)',
      'MILD_BARN_OWL': '🦉 Mild (Barn Owl)',
      'MODERATE_GOAT': '🐐 Moderate (Goat)',
      'HIGH_WHITE_TAILED_DEER': '🦌 High (Deer)',
      'VERY_HIGH_BOTTLENOSE_DOLPHIN': '🐬 Very High (Dolphin)',
      'DEATH_DRIVE_ANTECHINUS': '🐭 Death-Drive (Antechinus)',
    };
    return libidoMap[libidoLevel] || libidoLevel;
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient">
        <div className="container mx-auto py-4 sm:py-6 px-4 max-w-6xl">
          {/* Header skeleton */}
          <div className="mb-4 sm:mb-6">
            <div className="h-6 sm:h-8 w-24 sm:w-32 bg-muted animate-pulse rounded mb-2"></div>
            <div className="h-3 sm:h-4 w-48 sm:w-64 bg-muted animate-pulse rounded"></div>
          </div>

          {/* Content skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              <Card>
                <CardContent className="p-4 sm:p-6 space-y-3 sm:space-y-4">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-3 sm:h-4 bg-muted animate-pulse rounded"></div>
                  ))}
                </CardContent>
              </Card>
            </div>
            <div className="space-y-4 sm:space-y-6">
              <Card>
                <CardContent className="p-4 sm:p-6 space-y-3 sm:space-y-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-3 sm:h-4 bg-muted animate-pulse rounded"></div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Handle user not found
  if (error || !userDetail || !user) {
    notFound();
  }

  const userInitials = user.nickname?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?';
  const userName = user.nickname || user.email?.split('@')[0] || 'Unknown';

  return (
    <div className="min-h-screen bg-gradient">
      <div className="container mx-auto py-4 sm:py-6 px-4 max-w-6xl">
        {/* Header */}
        <div className="mb-4 sm:mb-6">
          <div className="flex items-center space-x-3 sm:space-x-4 mb-3 sm:mb-4">
            <Link href="/admin/users" className="flex items-center text-muted-foreground hover:text-foreground text-sm sm:text-base">
              <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
              Back to Users
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground">Admin User Profile</h1>
              <p className="text-sm sm:text-base text-muted-foreground">Detailed user information and management actions</p>
            </div>

            <div className="flex items-center flex-wrap gap-2">
              {getStatusBadge(user.status)}
              <Badge variant="outline" className="flex items-center space-x-1 text-xs sm:text-sm">
                <Shield className="w-3 h-3" />
                <span className="hidden sm:inline">Admin View</span>
                <span className="sm:hidden">Admin</span>
              </Badge>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            {/* User Overview Card */}
            <Card>
              <CardHeader className="pb-3 sm:pb-6">
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <User className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>User Information</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                {/* User Header */}
                <div className="flex items-start space-x-4">
                  <div className="relative">
                    {profile?.profilePictureUrl ? (
                      <Image
                        src={profile.profilePictureUrl}
                        alt={userName}
                        width={80}
                        height={80}
                        className="rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-secondary/20 flex items-center justify-center text-xl font-semibold">
                        {userInitials}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex items-center space-x-2">
                      <h2 className="text-2xl font-semibold">{userName}</h2>
                      {user.emailVerified && (
                        <Verified className="w-5 h-5 text-primary" />
                      )}
                    </div>

                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <div className="flex items-center space-x-1">
                        <Mail className="w-4 h-4" />
                        <span>{user.email}</span>
                      </div>
                      {userAge && (
                        <div className="flex items-center space-x-1">
                          <Calendar className="w-4 h-4" />
                          <span>{userAge} years old</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center space-x-2">
                      <Badge variant={user.emailVerified ? 'default' : 'outline'}>
                        {user.emailVerified ? 'Email Verified' : 'Email Unverified'}
                      </Badge>
                      {profile && (
                        <Badge variant="secondary">
                          Profile: {userDetail.profileCompleteness}%
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Basic Information */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Registration Date</Label>
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-muted-foreground" />
                      <span>{formatDate(user.createdAt)}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Last Updated</Label>
                    <div className="flex items-center space-x-2">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <span>{formatDate(user.updatedAt)}</span>
                    </div>
                  </div>

                  {user.phoneNumber && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Phone Number</Label>
                      <div className="flex items-center space-x-2">
                        <Phone className="w-4 h-4 text-muted-foreground" />
                        <span>{user.phoneNumber}</span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Profile Information Card */}
            {profile && (
              <Card>
                <CardHeader className="pb-3 sm:pb-6">
                  <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                    <User className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Profile Details</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  {/* Cover Image */}
                  {profile.coverPictureUrl && (
                    <div className="relative w-full h-32 rounded-lg overflow-hidden">
                      <Image
                        src={profile.coverPictureUrl}
                        alt="Cover"
                        fill
                        className="object-cover"
                      />
                    </div>
                  )}

                  {/* Bio */}
                  {profile.bio && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Bio</Label>
                      <p className="text-sm leading-relaxed">{profile.bio}</p>
                    </div>
                  )}

                  {/* Location */}
                  {profile.location && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-muted-foreground">Location</Label>
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4 text-muted-foreground" />
                        <span>{profile.location}</span>
                      </div>
                    </div>
                  )}

                  <Separator />

                  {/* Privacy Settings */}
                  <div className="space-y-3">
                    <Label className="text-sm font-medium text-muted-foreground">Privacy Settings</Label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3">
                      <div className="flex items-center justify-between p-2 sm:p-3 border rounded-lg">
                        <div className="flex items-center space-x-2">
                          {profile.showLocation ? <Eye className="w-3 h-3 sm:w-4 sm:h-4" /> : <EyeOff className="w-3 h-3 sm:w-4 sm:h-4" />}
                          <span className="text-xs sm:text-sm">Show Location</span>
                        </div>
                        <Badge variant={profile.showLocation ? 'default' : 'secondary'} className="text-xs">
                          {profile.showLocation ? 'Visible' : 'Hidden'}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between p-2 sm:p-3 border rounded-lg">
                        <div className="flex items-center space-x-2">
                          {profile.showAge ? <Eye className="w-3 h-3 sm:w-4 sm:h-4" /> : <EyeOff className="w-3 h-3 sm:w-4 sm:h-4" />}
                          <span className="text-xs sm:text-sm">Show Age</span>
                        </div>
                        <Badge variant={profile.showAge ? 'default' : 'secondary'} className="text-xs">
                          {profile.showAge ? 'Visible' : 'Hidden'}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between p-2 sm:p-3 border rounded-lg">
                        <div className="flex items-center space-x-2">
                          <User className="w-3 h-3 sm:w-4 sm:h-4" />
                          <span className="text-xs sm:text-sm">Searchable</span>
                        </div>
                        <Badge variant={profile.searchable ? 'default' : 'secondary'} className="text-xs">
                          {profile.searchable ? 'Yes' : 'No'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Identity Information Card */}
            {profile && (
              (profile.genderIdentity && profile.showGenderIdentity) ||
              (profile.sexualOrientation && profile.showSexualOrientation) ||
              (profile.relationshipStatus && profile.showRelationshipStatus) ||
              (profile.libidoLevel && profile.showLibidoLevel)
            ) && (
              <Card>
                <CardHeader className="pb-3 sm:pb-6">
                  <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                    <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Identity Information</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* Gender Identity */}
                    {profile.genderIdentity && profile.showGenderIdentity && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">Gender Identity</Label>
                        <div className="flex items-center space-x-2">
                          <User className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                          <span className="text-sm font-medium break-words">
                            {getGenderIdentityDisplay(profile.genderIdentity)}
                          </span>
                        </div>
                        <Badge variant={profile.showGenderIdentity ? 'default' : 'secondary'} className="text-xs">
                          {profile.showGenderIdentity ? 'Visible' : 'Hidden'}
                        </Badge>
                      </div>
                    )}

                    {/* Sexual Orientation */}
                    {profile.sexualOrientation && profile.showSexualOrientation && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">Sexual Orientation</Label>
                        <div className="flex items-center space-x-2">
                          <Heart className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                          <span className="text-sm font-medium break-words">
                            {getSexualOrientationDisplay(profile.sexualOrientation)}
                          </span>
                        </div>
                        <Badge variant={profile.showSexualOrientation ? 'default' : 'secondary'} className="text-xs">
                          {profile.showSexualOrientation ? 'Visible' : 'Hidden'}
                        </Badge>
                      </div>
                    )}

                    {/* Relationship Status */}
                    {profile.relationshipStatus && profile.showRelationshipStatus && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">Relationship Status</Label>
                        <div className="flex items-center space-x-2">
                          <Users className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                          <span className="text-sm font-medium break-words">
                            {getRelationshipStatusDisplay(profile.relationshipStatus)}
                          </span>
                        </div>
                        <Badge variant={profile.showRelationshipStatus ? 'default' : 'secondary'} className="text-xs">
                          {profile.showRelationshipStatus ? 'Visible' : 'Hidden'}
                        </Badge>
                      </div>
                    )}

                    {/* Libido Level */}
                    {profile.libidoLevel && profile.showLibidoLevel && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-muted-foreground">Libido Level</Label>
                        <div className="flex items-center space-x-2">
                          <Zap className="w-3 h-3 sm:w-4 sm:h-4 text-muted-foreground" />
                          <span className="text-sm font-medium break-words">
                            {getLibidoLevelDisplay(profile.libidoLevel)}
                          </span>
                        </div>
                        <Badge variant={profile.showLibidoLevel ? 'default' : 'secondary'} className="text-xs">
                          {profile.showLibidoLevel ? 'Visible' : 'Hidden'}
                        </Badge>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Looking For Card */}
            {profile?.lookingFor && profile.lookingFor.length > 0 && profile.showLookingFor && (
              <Card>
                <CardHeader className="pb-3 sm:pb-6">
                  <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                    <Search className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Looking For</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="text-sm font-medium text-muted-foreground">Interests</Label>
                      <Badge variant={profile.showLookingFor ? 'default' : 'secondary'} className="text-xs">
                        {profile.showLookingFor ? 'Visible' : 'Hidden'}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {getLookingForDisplay(profile.lookingFor).map((item, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-profile-stats text-foreground border border-border/30"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4 sm:space-y-6">
            {/* Actions Card */}
            {user.status === UserStatus.PENDING && (
              <Card>
                <CardHeader className="pb-3 sm:pb-6">
                  <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                    <UserCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>Admin Actions</span>
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Approve or reject this user&apos;s registration
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 sm:space-y-4">
                  {/* Admin Notes */}
                  <div className="space-y-2">
                    <Label htmlFor="adminNotes">Admin Notes (Optional)</Label>
                    <Textarea
                      id="adminNotes"
                      placeholder="Add any notes about this user..."
                      value={adminNotes}
                      onChange={(e) => setAdminNotes(e.target.value)}
                      rows={3}
                    />
                  </div>

                  <div className="flex flex-col space-y-2">
                    <Button
                      onClick={handleApprove}
                      disabled={isApproving}
                      className="w-full"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      {isApproving ? 'Approving...' : 'Approve User'}
                    </Button>

                    <Button
                      variant="destructive"
                      onClick={() => setShowRejectDialog(true)}
                      disabled={isRejecting}
                      className="w-full"
                    >
                      <XCircle className="w-4 h-4 mr-2" />
                      Reject User
                    </Button>
                  </div>

                  {/* Rejection Dialog */}
                  {showRejectDialog && (
                    <Card className="border-destructive/20 bg-destructive/5">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-center space-x-2 text-destructive">
                          <XCircle className="w-4 h-4" />
                          <span className="font-medium">Reject User</span>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="rejectionReason">Rejection Reason *</Label>
                          <Textarea
                            id="rejectionReason"
                            placeholder="Please provide a reason for rejection..."
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            rows={3}
                          />
                        </div>

                        <div className="flex space-x-2">
                          <Button
                            variant="destructive"
                            onClick={handleReject}
                            disabled={isRejecting || !rejectionReason.trim()}
                            className="flex-1"
                          >
                            {isRejecting ? 'Rejecting...' : 'Confirm Reject'}
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setShowRejectDialog(false);
                              setRejectionReason('');
                            }}
                            className="flex-1"
                          >
                            Cancel
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Social Stats Card */}
            {socialStats && (
              <Card>
                <CardHeader className="pb-3 sm:pb-6">
                  <CardTitle className="text-base sm:text-lg">Social Statistics</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 sm:space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm text-muted-foreground">Friends</span>
                    <Badge variant="outline" className="text-xs">{socialStats.friendsCount}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm text-muted-foreground">Posts</span>
                    <Badge variant="outline" className="text-xs">{socialStats.postsCount}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm text-muted-foreground">Comments</span>
                    <Badge variant="outline" className="text-xs">{socialStats.commentsCount}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs sm:text-sm text-muted-foreground">Likes Given</span>
                    <Badge variant="outline" className="text-xs">{socialStats.likesGivenCount}</Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Info Card */}
            <Card>
              <CardHeader className="pb-3 sm:pb-6">
                <CardTitle className="text-base sm:text-lg">Quick Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 sm:space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm text-muted-foreground">User ID</span>
                  <code className="text-xs bg-muted px-2 py-1 rounded break-all">{user.id}</code>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm text-muted-foreground">Account Status</span>
                  <div className="flex flex-wrap gap-1">
                    {getStatusBadge(user.status)}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm text-muted-foreground">Profile Complete</span>
                  <Badge variant={userDetail.hasProfile ? 'default' : 'secondary'} className="text-xs">
                    {userDetail.hasProfile ? 'Yes' : 'No'}
                  </Badge>
                </div>
                {userDetail.hasProfile && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm text-muted-foreground">Completeness</span>
                    <Badge variant="outline" className="text-xs">{userDetail.profileCompleteness}%</Badge>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
