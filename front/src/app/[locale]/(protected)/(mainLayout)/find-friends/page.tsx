'use client';

import { RelationshipActions } from '@/components/social/RelationshipActions';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { VerifiedBadge } from '@/components/ui/verified-badge';
import { useSearchUsers } from '@/hooks/api/useUserApi';
import { cn } from '@/lib/utils';
import { GenderIdentity, RelationshipStatus } from '@app/common/client';
import { MapPin, Search, Users } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';

export default function FindFriendsPage() {
  const t = useTranslations('findFriends');

  const GENDER_OPTIONS = [
    { value: GenderIdentity.MAN, label: t('filters.genderOptions.man') },
    { value: GenderIdentity.WOMAN, label: t('filters.genderOptions.woman') },
    { value: GenderIdentity.TRANS_MAN, label: t('filters.genderOptions.transMale') },
    { value: GenderIdentity.TRANS_WOMAN, label: t('filters.genderOptions.transFemale') },
    { value: GenderIdentity.NON_BINARY, label: t('filters.genderOptions.nonBinary') },
    { value: GenderIdentity.GENDERFLUID, label: t('filters.genderOptions.genderfluid') },
    { value: GenderIdentity.AGENDER, label: t('filters.genderOptions.agender') },
    { value: GenderIdentity.GENDERQUEER, label: t('filters.genderOptions.genderqueer') },
    { value: GenderIdentity.TRAV_MALE_CROSS_DRESSER, label: t('filters.genderOptions.travMale') },
  ];

  const RELATIONSHIP_OPTIONS = [
    { value: RelationshipStatus.SINGLE, label: t('filters.relationshipOptions.single') },
    { value: RelationshipStatus.COUPLE_MARRIED, label: t('filters.relationshipOptions.couple') },
    { value: RelationshipStatus.OPEN_RELATIONSHIP, label: t('filters.relationshipOptions.open') },
    { value: RelationshipStatus.POLYAMOROUS, label: t('filters.relationshipOptions.polyamorous') },
  ];
  const [nameQuery, setNameQuery] = useState('');
  const [location, setLocation] = useState('');
  const [selectedGenders, setSelectedGenders] = useState<string[]>([]);
  const [selectedRelationships, setSelectedRelationships] = useState<string[]>([]);
  const [ageRange, setAgeRange] = useState<[number, number]>([18, 80]);
  const [showVerifiedOnly, setShowVerifiedOnly] = useState(false);

  const toggleGender = (gender: string) => {
    setSelectedGenders(prev =>
      prev.includes(gender) ? prev.filter(g => g !== gender) : [...prev, gender]
    );
  };

  const toggleRelationship = (status: string) => {
    setSelectedRelationships(prev =>
      prev.includes(status) ? prev.filter(s => s !== status) : [...prev, status]
    );
  };

  const searchParams = useMemo(() => ({
    query: nameQuery || undefined,
    location: location || undefined,
    genderIdentities: selectedGenders.length > 0 ? selectedGenders : undefined,
    relationshipStatuses: selectedRelationships.length > 0 ? selectedRelationships : undefined,
    minAge: ageRange[0],
    maxAge: ageRange[1],
    limit: 20,
  }), [nameQuery, location, selectedGenders, selectedRelationships, ageRange]);

  const hasActiveFilters = nameQuery || location ||
    selectedGenders.length > 0 || selectedRelationships.length > 0 ||
    ageRange[0] !== 18 || ageRange[1] !== 80;

  const { data: users = [], isLoading, error } = useSearchUsers(searchParams, Boolean(hasActiveFilters));
  const displayUsers = useMemo(() => {
    const userList = users || [];
    if (showVerifiedOnly) {
      return userList.filter(user => {
        const userWithVerification = user as { identityVerified?: boolean };
        return userWithVerification.identityVerified === true;
      });
    }
    return userList;
  }, [users, showVerifiedOnly]);

  return (
    <div className='mx-auto max-w-7xl space-y-8'>
      {/* Modern Header */}
      <div className='space-y-3'>
        <h1 className='text-4xl font-bold tracking-tight'>{t('title')}</h1>
        <p className='text-lg text-muted-foreground'>
          {t('description')}
        </p>
      </div>

      {/* Search & Filters Section */}
      <div className='rounded-2xl border bg-card p-8 shadow-sm'>
        {/* Search Inputs */}
        <div className='mb-8 grid gap-4 md:grid-cols-2'>
          <div className='relative'>
            <Search className='absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground' />
            <Input
              placeholder={t('search.namePlaceholder')}
              value={nameQuery}
              onChange={e => setNameQuery(e.target.value)}
              className='h-12 pl-10 text-base'
            />
          </div>
          <div className='relative'>
            <MapPin className='absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground' />
            <Input
              placeholder={t('search.locationPlaceholder')}
              value={location}
              onChange={e => setLocation(e.target.value)}
              className='h-12 pl-10 text-base'
            />
          </div>
        </div>

        {/* Filters Grid */}
        <div className='grid gap-8 md:grid-cols-3'>
          {/* Gender Filter */}
          <div className='space-y-4'>
            <h3 className='text-sm font-semibold uppercase tracking-wider text-muted-foreground'>
              {t('filters.gender')}
            </h3>
            <div className='flex flex-wrap gap-2'>
              {GENDER_OPTIONS.map(option => (
                <button
                  key={option.value}
                  type='button'
                  onClick={() => toggleGender(option.value)}
                >
                  <Badge
                    variant={selectedGenders.includes(option.value) ? 'default' : 'outline'}
                    className={cn(
                      'cursor-pointer px-3 py-1.5 text-sm font-medium transition-all',
                      selectedGenders.includes(option.value)
                        ? 'shadow-sm'
                        : 'hover:bg-muted'
                    )}
                  >
                    {option.label}
                  </Badge>
                </button>
              ))}
            </div>
          </div>

          {/* Relationship Status Filter */}
          <div className='space-y-4'>
            <h3 className='text-sm font-semibold uppercase tracking-wider text-muted-foreground'>
              {t('filters.relationship')}
            </h3>
            <div className='flex flex-wrap gap-2'>
              {RELATIONSHIP_OPTIONS.map(option => (
                <button
                  key={option.value}
                  type='button'
                  onClick={() => toggleRelationship(option.value)}
                >
                  <Badge
                    variant={selectedRelationships.includes(option.value) ? 'default' : 'outline'}
                    className={cn(
                      'cursor-pointer px-3 py-1.5 text-sm font-medium transition-all',
                      selectedRelationships.includes(option.value)
                        ? 'shadow-sm'
                        : 'hover:bg-muted'
                    )}
                  >
                    {option.label}
                  </Badge>
                </button>
              ))}
            </div>
          </div>

          {/* Age Range Filter */}
          <div className='space-y-4'>
            <h3 className='text-sm font-semibold uppercase tracking-wider text-muted-foreground'>
              {t('filters.ageRange', { min: ageRange[0], max: ageRange[1] })}
            </h3>
            <div className='space-y-4 pt-2'>
              <Slider
                value={ageRange}
                onValueChange={(value) => setAgeRange(value as [number, number])}
                min={18}
                max={80}
                step={1}
                className='w-full'
              />
              <div className='flex justify-between text-xs text-muted-foreground'>
                <span>{t('filters.ageLabel', { years: 18 })}</span>
                <span>{t('filters.ageLabel', { years: 80 })}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Verified Only Toggle */}
        <div className='mt-6 flex items-center justify-between rounded-lg border bg-muted/50 p-4'>
          <div className='flex items-center space-x-3'>
            <Label htmlFor='verified-only' className='text-sm font-medium cursor-pointer'>
              {t('filters.verifiedOnly')}
            </Label>
          </div>
          <Switch
            id='verified-only'
            checked={showVerifiedOnly}
            onCheckedChange={setShowVerifiedOnly}
          />
        </div>
      </div>

      {/* Results Section */}
      <div className='space-y-6'>
        {/* Results Header */}
        <div className='flex items-center justify-between'>
          <div className='flex items-center gap-3'>
            <Users className='h-6 w-6 text-primary' />
            <h2 className='text-2xl font-semibold'>
              {hasActiveFilters && displayUsers.length > 0 && t('results.count', { count: displayUsers.length })}
              {hasActiveFilters && displayUsers.length === 0 && t('results.noResults')}
              {!hasActiveFilters && t('results.title')}
            </h2>
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className='grid gap-4'>
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className='flex items-center gap-4 rounded-xl border bg-card p-6'
              >
                <div className='h-16 w-16 animate-pulse rounded-full bg-muted' />
                <div className='flex-1 space-y-3'>
                  <div className='h-5 w-32 animate-pulse rounded bg-muted' />
                  <div className='h-4 w-24 animate-pulse rounded bg-muted' />
                </div>
                <div className='h-10 w-28 animate-pulse rounded-lg bg-muted' />
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {error && !isLoading && (
          <div className='flex flex-col items-center justify-center rounded-xl border bg-card py-16 text-center'>
            <Search className='mb-4 h-12 w-12 text-muted-foreground' />
            <h3 className='mb-2 text-lg font-medium'>{t('error.title')}</h3>
            <p className='text-sm text-muted-foreground'>{t('error.description')}</p>
          </div>
        )}

        {/* Empty State - No Filters */}
        {!isLoading && !error && !hasActiveFilters && (
          <div className='flex flex-col items-center justify-center rounded-xl border bg-card py-20 text-center'>
            <Search className='mb-6 h-16 w-16 text-muted-foreground' />
            <h3 className='mb-2 text-xl font-semibold'>{t('empty.noFilters.title')}</h3>
            <p className='text-muted-foreground'>
              {t('empty.noFilters.description')}
            </p>
          </div>
        )}

        {/* Empty State - No Results */}
        {!isLoading && !error && hasActiveFilters && displayUsers.length === 0 && (
          <div className='flex flex-col items-center justify-center rounded-xl border bg-card py-16 text-center'>
            <Search className='mb-4 h-12 w-12 text-muted-foreground' />
            <h3 className='mb-2 text-lg font-medium'>{t('empty.noResults.title')}</h3>
            <p className='text-sm text-muted-foreground'>
              {t('empty.noResults.description')}
            </p>
          </div>
        )}

        {/* Results Grid */}
        {!isLoading && !error && displayUsers.length > 0 && (
          <div className='grid gap-4'>
            {displayUsers.map(user => {
              const userInitials = user.nickname?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?';
              const userName = user.nickname || user.email?.split('@')[0] || t('unknown');

              return (
                <Link
                  key={user.id}
                  href={`/profile/${user.slug}`}
                  className='group flex items-center gap-5 rounded-xl border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-md'
                >
                  {/* Avatar */}
                  <Avatar className='h-16 w-16 ring-2 ring-background transition-all group-hover:ring-primary/20'>
                    <AvatarImage src={user?.profile?.profilePictureUrl} alt={userName} />
                    <AvatarFallback className='text-lg font-semibold'>
                      {userInitials}
                    </AvatarFallback>
                  </Avatar>

                  {/* User Info */}
                  <div className='flex-1 space-y-1'>
                    <div className='flex items-center gap-2'>
                      <h3 className='text-lg font-semibold transition-colors group-hover:text-primary'>
                        {userName}
                      </h3>
                      <VerifiedBadge
                        verified={(user as { identityVerified?: boolean }).identityVerified ?? false}
                        size='sm'
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div onClick={(e) => e.preventDefault()}>
                    <RelationshipActions
                      userId={user.id}
                      userName={userName}
                      variant='compact'
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
