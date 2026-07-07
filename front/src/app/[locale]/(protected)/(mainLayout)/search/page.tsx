'use client';

import { RelationshipActions } from '@/components/social/RelationshipActions';
import Loading from '@/components/ui/Loading';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSearchUsers } from '@/hooks/api/useUserApi';
import { Filter, Search, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';

interface SearchFilters {
  query: string;
  location?: string;
  gender?: string;
  sortBy: 'relevance' | 'newest' | 'alphabetical';
  limit: number;
  offset: number;
}

function SearchPageContent() {
  const t = useTranslations('search');
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [filters, setFilters] = useState<SearchFilters>({
    query: initialQuery,
    sortBy: 'relevance',
    limit: 20,
    offset: 0,
  });

  const [showFilters, setShowFilters] = useState(false);
  const [localQuery, setLocalQuery] = useState(initialQuery);

  // Update local query when URL params change
  useEffect(() => {
    const urlQuery = searchParams.get('q') || '';
    setLocalQuery(urlQuery);
    setFilters(prev => ({ ...prev, query: urlQuery, offset: 0 }));
  }, [searchParams]);

  const shouldSearch = filters.query.trim().length >= 2;
  const {
    data: searchResults = [],
    isLoading,
    error,
  } = useSearchUsers(
    {
      query: filters.query.trim(),
      limit: filters.limit,
      offset: filters.offset,
    },
    shouldSearch,
  );

  const handleSearch = useCallback(
    (query: string) => {
      const params = new URLSearchParams();
      if (query.trim()) {
        params.set('q', query.trim());
      }
      router.push(`/search?${params.toString()}`);
    },
    [router],
  );

  const handleQuerySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(localQuery);
  };

  const handleFilterChange = (
    key: keyof SearchFilters,
    value: string | number | undefined,
  ) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      offset: key !== 'offset' ? 0 : (value as number), // Reset offset when other filters change
    }));
  };

  const handleLoadMore = () => {
    setFilters(prev => ({ ...prev, offset: prev.offset + prev.limit }));
  };

  const clearFilters = () => {
    setFilters(prev => ({
      query: prev.query,
      sortBy: 'relevance',
      limit: 20,
      offset: 0,
    }));
    setShowFilters(false);
  };

  // Filter and sort results (client-side for now)
  const filteredResults = searchResults.filter(user => {
    if (
      filters.location &&
      user.email &&
      !user.email.toLowerCase().includes(filters.location.toLowerCase())
    ) {
      return false; // Note: We don't have location in UserResponseDto, using email as placeholder
    }
    return true;
  });

  const sortedResults = [...filteredResults].sort((a, b) => {
    switch (filters.sortBy) {
      case 'alphabetical':
        return (a.nickname || a.email || '').localeCompare(
          b.nickname || b.email || '',
        );
      case 'newest':
        return (
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      case 'relevance':
      default:
        return 0; // Keep original order
    }
  });

  return (
    <div className='container mx-auto px-4 py-6 max-w-6xl'>
      <div className='space-y-6'>
        {/* Search Header */}
        <div className='flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4'>
          <div>
            <h1 className='text-2xl font-bold text-foreground flex items-center space-x-2'>
              <Search className='h-6 w-6' />
              <span>{t('title')}</span>
            </h1>
            {shouldSearch && (
              <p className='text-sm text-muted-foreground mt-1'>
                {isLoading
                  ? t('searching')
                  : t('resultsFound', { count: sortedResults.length })}
                {filters.query && ` ${t('for', { query: filters.query })}`}
              </p>
            )}
          </div>

          <Button
            variant='outline'
            onClick={() => setShowFilters(!showFilters)}
            className='lg:w-auto'
          >
            <Filter className='h-4 w-4 mr-2' />
            {t('filters')}
            {showFilters && <span className='ml-2'>✗</span>}
          </Button>
        </div>

        {/* Search Bar */}
        <Card>
          <CardContent className='p-4'>
            <form onSubmit={handleQuerySubmit} className='flex space-x-3'>
              <div className='relative flex-1'>
                <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground' />
                <Input
                  value={localQuery}
                  onChange={e => setLocalQuery(e.target.value)}
                  placeholder={t('placeholder')}
                  className='pl-10'
                />
              </div>
              <Button type='submit'>{t('searchButton')}</Button>
            </form>
          </CardContent>
        </Card>

        {/* Filters Panel */}
        {showFilters && (
          <Card>
            <CardHeader>
              <CardTitle className='text-lg'>{t('filtersPanel.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                <div>
                  <label className='text-sm font-medium text-foreground mb-2 block'>
                    {t('filtersPanel.location.label')}
                  </label>
                  <Input
                    value={filters.location || ''}
                    onChange={e =>
                      handleFilterChange(
                        'location',
                        e.target.value || undefined,
                      )
                    }
                    placeholder={t('filtersPanel.location.placeholder')}
                  />
                </div>

                <div>
                  <label className='text-sm font-medium text-foreground mb-2 block'>
                    {t('filtersPanel.gender.label')}
                  </label>
                  <Select
                    value={filters.gender || ''}
                    onValueChange={value =>
                      handleFilterChange('gender', value || undefined)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t('filtersPanel.gender.any')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value=''>{t('filtersPanel.gender.any')}</SelectItem>
                      <SelectItem value='MALE'>{t('filtersPanel.gender.male')}</SelectItem>
                      <SelectItem value='FEMALE'>{t('filtersPanel.gender.female')}</SelectItem>
                      <SelectItem value='NON_BINARY'>{t('filtersPanel.gender.nonBinary')}</SelectItem>
                      <SelectItem value='OTHER'>{t('filtersPanel.gender.other')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className='text-sm font-medium text-foreground mb-2 block'>
                    {t('filtersPanel.sortBy.label')}
                  </label>
                  <Select
                    value={filters.sortBy}
                    onValueChange={value =>
                      handleFilterChange(
                        'sortBy',
                        value,
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value='relevance'>{t('filtersPanel.sortBy.relevance')}</SelectItem>
                      <SelectItem value='alphabetical'>{t('filtersPanel.sortBy.alphabetical')}</SelectItem>
                      <SelectItem value='newest'>{t('filtersPanel.sortBy.newest')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className='flex items-center space-x-3 mt-4'>
                <Button variant='outline' onClick={clearFilters} size='sm'>
                  {t('filtersPanel.clearFilters')}
                </Button>
                <Badge variant='outline' className='text-xs'>
                  {t('filtersPanel.resultsCount', { count: filteredResults.length })}
                </Badge>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Search Results */}
        <div className='space-y-4'>
          {!shouldSearch && (
            <Card>
              <CardContent className='p-8 text-center'>
                <Users className='h-12 w-12 text-muted-foreground mx-auto mb-4' />
                <h3 className='text-lg font-semibold text-foreground mb-2'>
                  {t('empty.title')}
                </h3>
                <p className='text-sm text-muted-foreground'>
                  {t('empty.description')}
                </p>
              </CardContent>
            </Card>
          )}

          {isLoading && shouldSearch && (
            <div className='space-y-4'>
              {Array.from({ length: 3 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className='p-6'>
                    <div className='flex items-center space-x-4'>
                      <div className='h-16 w-16 bg-muted animate-pulse rounded-full'></div>
                      <div className='flex-1 space-y-2'>
                        <div className='h-4 w-48 bg-muted animate-pulse rounded'></div>
                        <div className='h-3 w-32 bg-muted animate-pulse rounded'></div>
                        <div className='h-3 w-64 bg-muted animate-pulse rounded'></div>
                      </div>
                      <div className='space-x-2'>
                        <div className='h-8 w-20 bg-muted animate-pulse rounded'></div>
                        <div className='h-8 w-16 bg-muted animate-pulse rounded inline-block'></div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {error && (
            <Card>
              <CardContent className='p-8 text-center'>
                <div className='text-destructive mb-4'>
                  <Search className='h-8 w-8 mx-auto' />
                </div>
                <h3 className='text-lg font-semibold text-foreground mb-2'>
                  {t('error.title')}
                </h3>
                <p className='text-sm text-muted-foreground'>
                  {t('error.description')}
                </p>
                <Button
                  variant='outline'
                  onClick={() => handleSearch(filters.query)}
                  className='mt-4'
                >
                  {t('error.retry')}
                </Button>
              </CardContent>
            </Card>
          )}

          {!isLoading && shouldSearch && sortedResults.length === 0 && (
            <Card>
              <CardContent className='p-8 text-center'>
                <Users className='h-12 w-12 text-muted-foreground mx-auto mb-4' />
                <h3 className='text-lg font-semibold text-foreground mb-2'>
                  {t('noResults.title')}
                </h3>
                <p className='text-sm text-muted-foreground mb-4'>
                  {t('noResults.description')}
                </p>
                <Button variant='outline' onClick={clearFilters}>
                  {t('filtersPanel.clearFilters')}
                </Button>
              </CardContent>
            </Card>
          )}

          {!isLoading && shouldSearch && sortedResults.length > 0 && (
            <>
              <div className='space-y-4'>
                {sortedResults.map(user => {
                  const userInitials = user.nickname?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || '?';
                  const userName = user.nickname || user.email?.split('@')[0] || 'Unknown';

                  return (
                    <Card
                      key={user.id}
                      className='hover:shadow-md transition-shadow'
                    >
                      <CardContent className='p-6'>
                        <div className='flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0'>
                          <div className='flex items-center space-x-4'>
                            <Link href={`/profile/${user.slug}`}>
                              <Avatar className='h-16 w-16 hover:ring-2 hover:ring-primary/20 transition-all cursor-pointer'>
                                <AvatarImage src={undefined} alt={userName} />
                                <AvatarFallback className='text-lg font-medium bg-primary/10 text-primary'>
                                  {userInitials}
                                </AvatarFallback>
                              </Avatar>
                            </Link>

                            <div className='flex-1 min-w-0'>
                              <Link
                                href={`/profile/${user.slug}`}
                                className='hover:text-primary transition-colors'
                              >
                                <h3 className='text-lg font-semibold text-foreground truncate'>
                                  {userName}
                                </h3>
                              </Link>

                              <div className='flex items-center space-x-4 mt-2 text-xs text-muted-foreground'>
                                <span>
                                  {t('user.joined', {
                                    date: new Date(user.createdAt).toLocaleDateString()
                                  })}
                                </span>
                                {user.email && (
                                  <>
                                    <span>•</span>
                                    <Badge
                                      variant='secondary'
                                      className='text-xs'
                                    >
                                      {t('user.verified')}
                                    </Badge>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className='flex items-center space-x-3'>
                            <RelationshipActions
                              userId={user.id}
                              userName={userName}
                              variant='compact'
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>

              {/* Load More Button */}
              {sortedResults.length >= filters.limit && (
                <div className='text-center'>
                  <Button
                    variant='outline'
                    onClick={handleLoadMore}
                    disabled={isLoading}
                    className='w-full lg:w-auto'
                  >
                    {isLoading ? t('loading') : t('loadMore')}
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SearchPage() {
  const t = useTranslations('search');

  return (
    <Suspense fallback={<Loading description={t('loadingPage')} fullscreen />}>
      <SearchPageContent />
    </Suspense>
  );
}
