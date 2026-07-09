'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { usePendingPosts, usePendingUsersCount } from '@/hooks/api/useAdminApi';
import { useAuthApi, useCurrentUser } from '@/hooks/api/useAuthApi';
import { usePendingBioApprovals } from '@/hooks/api/useProfileApi';
import { usePendingReportsCount } from '@/hooks/api/useProfileReportApi';
import { UserRole } from '@app/common/client';
import {
  AlertTriangle,
  Calendar,
  CheckCircle,
  FileText,
  Home,
  LogOut,
  MapPin,
  MessageCircle,
  Newspaper,
  Settings,
  Shield,
  UserPlus,
  Users,
  Users2,
  Video,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';

interface NavigationItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  pathMatch: 'exact' | 'starts_with';
  badge: string | null;
  isActive: boolean;
}

interface AdminNavigationItem extends NavigationItem {
  showPendingCount?: boolean;
}

const getNavigationItems = (t: (key: string) => string): NavigationItem[] => [
  {
    title: t('navigation.home'),
    url: '/',
    icon: Home,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
  },
  {
    title: t('navigation.lovarinos'),
    url: '/friends',
    icon: Users,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
  },
  {
    title: t('navigation.findLovarinos'),
    url: '/find-friends',
    icon: UserPlus,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
  },
  {
    title: t('navigation.messages'),
    url: '/messages',
    icon: MessageCircle,
    badge: null,
    pathMatch: 'exact',
    isActive: true,
  },
  {
    title: t('navigation.groups'),
    url: '/groups',
    icon: Users2,
    pathMatch: 'exact',
    badge: t('badges.soon'),
    isActive: false,
  },
  {
    title: t('navigation.travels'),
    url: '/travels',
    icon: MapPin,
    pathMatch: 'exact',
    badge: t('badges.soon'),
    isActive: false,
  },
  {
    title: t('navigation.events'),
    url: '/events',
    icon: Calendar,
    pathMatch: 'exact',
    badge: t('badges.soon'),
    isActive: false,
  },
  {
    title: t('navigation.news'),
    url: '/news',
    icon: Newspaper,
    pathMatch: 'exact',
    badge: t('badges.soon'),
    isActive: false,
  },
  {
    title: t('navigation.liveSessions'),
    url: '/live',
    icon: Video,
    pathMatch: 'exact',
    badge: t('badges.soon'),
    isActive: false,
  },
  {
    title: t('navigation.videoStudio'),
    url: '/video-studio',
    icon: Video,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
  },
  {
    title: t('navigation.settings'),
    url: '/settings',
    icon: Settings,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
  },
];

const getAdminNavigationItems = (t: (key: string) => string): AdminNavigationItem[] => [
  {
    title: t('admin.dashboard'),
    url: '/admin',
    icon: Shield,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
  },
  {
    title: t('admin.userManagement'),
    url: '/admin/users',
    icon: Users,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
    showPendingCount: true,
  },
  {
    title: t('admin.validations'),
    url: '/admin/validations',
    icon: CheckCircle,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
  },
  {
    title: t('admin.bioApprovals'),
    url: '/admin/bio',
    icon: FileText,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
    showPendingCount: true,
  },
  {
    title: t('admin.pendingPosts'),
    url: '/admin/posts/pending',
    icon: FileText,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
    showPendingCount: true,
  },
  {
    title: t('admin.profileReports'),
    url: '/admin/reports',
    icon: AlertTriangle,
    pathMatch: 'exact',
    badge: null,
    isActive: true,
    showPendingCount: true,
  },
  // Support removed - migrated to Crisp (external)
];

// const userGroups = [
//   { name: 'Tech Enthusiasts', avatar: '💻', members: '234', url: '#' },
//   { name: 'Travel Bugs', avatar: '✈️', members: '156', url: '#' },
//   { name: 'Cooking Masters', avatar: '👨‍🍳', members: '89', url: '#' },
// ];

export function AppSidebar() {
  const t = useTranslations('appSidebar');
  const pathname = usePathname();
  const { logoutUser } = useAuthApi();
  const { data: user } = useCurrentUser();
  const isAdmin = user?.roles?.includes(UserRole.ADMIN);
  const isModeratorOrAdmin =
    user?.roles?.includes(UserRole.ADMIN) ||
    user?.roles?.includes(UserRole.MODERATOR);

  const { data: pendingUsersCount } = usePendingUsersCount(isAdmin);
  const { data: pendingBios, isLoading: isLoadingBios } = usePendingBioApprovals(isAdmin);
  const { data: pendingPosts } = usePendingPosts(50, isAdmin);
  const { data: pendingReportsCount, isLoading: isLoadingReports } = usePendingReportsCount(isAdmin);

  const displayName = user?.nickname ?? user?.email?.split('@')[0] ?? t('user.unknownName');
  const profilePictureUrl = user?.profile?.profilePictureUrl;

  const navigationItems = getNavigationItems(t).filter(item => {
    if (item.url === '/video-studio') {
      return Boolean(isModeratorOrAdmin);
    }
    return true;
  });
  const adminNavigationItems = getAdminNavigationItems(t);

  console.log(user);

  return (
    <Sidebar
      variant='inset'
      className='bg-sidebar/50 backdrop-blur-sm border-r-2 border-purple-200/20 dark:border-sidebar-border/20'
    >
      {/* Header with Logo */}
      <SidebarHeader className='border-b border-purple-200/20 dark:border-sidebar-border/10 bg-sidebar/30 py-4 sm:py-6'>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size='lg' asChild className='h-16 px-4 w-full'>
              <Link href='/' className='w-full'>
                <div className='w-full flex justify-center items-center'>
                  <Image
                    src='/icons/lovaville-logo.png'
                    alt={t('user.logoAlt')}
                    className='h-auto w-44 max-w-full object-contain transition-transform hover:scale-105 drop-shadow-sm'
                    priority
                    width={1319}
                    height={354}
                  />
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        {/* User Profile Section */}
        <SidebarMenu className='mt-2 sm:mt-4'>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              size='lg'
              className='h-12 sm:h-14 px-2 sm:px-4 hover:!bg-gradient-to-r hover:from-purple-100/50 hover:to-indigo-100/40 hover:shadow-sm dark:hover:!bg-purple-900/30 rounded-lg transition-all duration-200 group'
            >
              <Link href={`/profile/${user?.slug}`}>
                <Avatar className='h-8 w-8 sm:h-10 sm:w-10 ring-2 ring-purple-400/30 dark:ring-sidebar-primary/20'>
                  <AvatarImage src={profilePictureUrl} alt={t('user.avatarAlt')} />
                  <AvatarFallback className='bg-gradient-to-br from-purple-600 to-indigo-600 text-white text-xs sm:text-sm font-semibold'>
                    {displayName?.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div className='grid flex-1 text-left text-xs sm:text-sm leading-tight min-w-0'>
                  <span className='truncate font-semibold text-sidebar-foreground group-hover:!text-purple-800 dark:group-hover:!text-white transition-all duration-200'>
                    {displayName}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className='bg-sidebar/20 backdrop-blur-sm scrollbar-modern'>
        {/* Main Navigation */}
        <SidebarGroup className='py-2 sm:py-4'>
          <SidebarGroupLabel className='px-2 sm:px-4 pb-1 sm:pb-2 text-[10px] sm:text-xs font-semibold !text-purple-700 dark:!text-purple-400 uppercase tracking-wider'>
            {t('navigation.label')}
          </SidebarGroupLabel>
          <SidebarGroupContent className='px-2 sm:px-3'>
            <SidebarMenu className='space-y-1'>
              {navigationItems.map(item => {
                const Icon = item.icon;
                const isCurrentPath =
                  item.pathMatch === 'exact'
                    ? pathname === item.url
                    : pathname.startsWith(item.url);

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild={item.isActive}
                      isActive={isCurrentPath}
                      tooltip={
                        item.isActive
                          ? item.title
                          : t('tooltips.comingSoon', { title: item.title })
                      }
                      className={`h-9 sm:h-11 px-2 sm:px-4 text-xs sm:text-sm font-medium rounded-lg transition-all duration-200 ${
                        item.isActive
                          ? 'hover:!bg-gradient-to-r hover:from-purple-100/50 hover:to-indigo-100/40 hover:!text-purple-800 hover:shadow-sm dark:hover:!bg-purple-900/30 dark:hover:!text-white data-[active=true]:!bg-purple-100/50 dark:data-[active=true]:!bg-purple-900/40 data-[active=true]:!text-purple-700 dark:data-[active=true]:!text-white data-[active=true]:font-semibold'
                          : 'opacity-75 cursor-not-allowed hover:!bg-gradient-to-r hover:from-purple-50/50 hover:to-indigo-50/40 dark:hover:!bg-purple-900/20 dark:hover:!text-white hover:opacity-90'
                      }`}
                    >
                      {item.isActive ? (
                        <a href={item.url} className='flex items-center gap-2 w-full'>
                          <Icon className='w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0' />
                          <span className='truncate'>{item.title}</span>
                        </a>
                      ) : (
                        <div className='flex items-center gap-2 pointer-events-none w-full'>
                          <Icon className='w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0' />
                          <span className='truncate'>{item.title}</span>
                        </div>
                      )}
                    </SidebarMenuButton>
                    {item.badge && (
                      <SidebarMenuBadge
                        className={`font-semibold text-[10px] sm:text-xs whitespace-nowrap ${
                          item.badge === t('badges.soon')
                            ? 'bg-orange-500/20 text-orange-600 border border-orange-500/30'
                            : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-0'
                        }`}
                      >
                        {item.badge}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Admin Navigation */}
        {isAdmin && (
          <SidebarGroup className='py-2 sm:py-4'>
            <SidebarGroupLabel className='px-2 sm:px-4 pb-1 sm:pb-2 text-[10px] sm:text-xs font-semibold !text-purple-700 dark:!text-purple-400 uppercase tracking-wider'>
              {t('admin.label')}
            </SidebarGroupLabel>
            <SidebarGroupContent className='px-2 sm:px-3'>
              <SidebarMenu className='space-y-1'>
                {adminNavigationItems.map(item => {
                  const Icon = item.icon;
                  const isCurrentPath =
                    item.pathMatch === 'exact'
                      ? pathname === item.url
                      : pathname.startsWith(item.url);

                  return (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild={item.isActive}
                        isActive={isCurrentPath}
                        tooltip={
                          item.isActive
                            ? item.title
                            : t('tooltips.comingSoon', { title: item.title })
                        }
                        className={`h-9 sm:h-11 px-2 sm:px-4 text-xs sm:text-sm font-medium rounded-lg transition-all duration-200 ${
                          item.isActive
                            ? 'hover:!bg-gradient-to-r hover:from-purple-100/50 hover:to-indigo-100/40 hover:!text-purple-800 hover:shadow-sm dark:hover:!bg-purple-900/30 dark:hover:!text-white data-[active=true]:!bg-purple-100/50 dark:data-[active=true]:!bg-purple-900/40 data-[active=true]:!text-purple-700 dark:data-[active=true]:!text-white data-[active=true]:font-semibold'
                            : 'opacity-75 cursor-not-allowed hover:!bg-gradient-to-r hover:from-purple-50/50 hover:to-indigo-50/40 dark:hover:!bg-purple-900/20 dark:hover:!text-white hover:opacity-90'
                        }`}
                      >
                        {item.isActive ? (
                          <a href={item.url} className='flex items-center gap-2 w-full'>
                            <Icon className='w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0' />
                            <span className='truncate'>{item.title}</span>
                          </a>
                        ) : (
                          <div className='flex items-center gap-2 pointer-events-none w-full'>
                            <Icon className='w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0' />
                            <span className='truncate'>{item.title}</span>
                          </div>
                        )}
                      </SidebarMenuButton>
                      {item.badge && (
                        <SidebarMenuBadge
                          className={`font-semibold text-[10px] sm:text-xs whitespace-nowrap ${
                            item.badge === t('badges.soon')
                              ? 'bg-orange-500/20 text-orange-600 border border-orange-500/30'
                              : 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white border-0'
                          }`}
                        >
                          {item.badge}
                        </SidebarMenuBadge>
                      )}
                      {item.showPendingCount && (
                        <>
                          {item.title === t('admin.userManagement') && pendingUsersCount && pendingUsersCount.count > 0 && (
                            <SidebarMenuBadge className='bg-purple-500/20 text-purple-700 dark:bg-warning/20 dark:text-warning border border-purple-500/30 dark:border-warning/30 font-semibold text-[10px] sm:text-xs'>
                              {pendingUsersCount.count}
                            </SidebarMenuBadge>
                          )}
                          {item.title === t('admin.bioApprovals') && !isLoadingBios && pendingBios && pendingBios.length > 0 && (
                            <SidebarMenuBadge className='bg-indigo-500/20 text-indigo-700 dark:bg-info/20 dark:text-info border border-indigo-500/30 dark:border-info/30 font-semibold text-[10px] sm:text-xs'>
                              {pendingBios.length}
                            </SidebarMenuBadge>
                          )}
                          {item.title === t('admin.profileReports') && !isLoadingReports && pendingReportsCount !== undefined && pendingReportsCount > 0 && (
                            <SidebarMenuBadge className='bg-indigo-500/20 text-indigo-700 dark:bg-info/20 dark:text-info border border-indigo-500/30 dark:border-info/30 font-semibold text-[10px] sm:text-xs'>
                              {pendingReportsCount}
                            </SidebarMenuBadge>
                          )}
                          {item.title === t('admin.pendingPosts') && pendingPosts && pendingPosts.length > 0 && (
                            <SidebarMenuBadge className='bg-purple-500/20 text-purple-700 dark:bg-warning/20 dark:text-warning border border-purple-500/30 dark:border-warning/30 font-semibold text-[10px] sm:text-xs'>
                              {pendingPosts.length}
                            </SidebarMenuBadge>
                          )}
                        </>
                      )}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* <SidebarSeparator className='mx-4 bg-sidebar-border/20' /> */}

        {/* Your Groups */}
        {/* <SidebarGroup className='py-4'>
          <div className='flex items-center justify-between px-4 pb-2'>
            <SidebarGroupLabel className='text-xs font-semibold text-sidebar-foreground/70 uppercase tracking-wider'>
              Your Groups
            </SidebarGroupLabel>
            <SidebarGroupAction
              title='Add Group'
              className='h-6 w-6 rounded-md hover:bg-sidebar-accent/60 text-sidebar-foreground/60 hover:text-sidebar-foreground'
            >
              <Plus className='w-4 h-4' />
              <span className='sr-only'>Add Group</span>
            </SidebarGroupAction>
          </div>
          <SidebarGroupContent className='px-3'>
            <SidebarMenu className='space-y-1'>
              {userGroups.map(group => (
                <SidebarMenuItem key={group.name}>
                  <SidebarMenuButton
                    asChild
                    className='h-10 px-4 text-sm rounded-lg hover:bg-sidebar-accent/60'
                  >
                    <a href={group.url}>
                      <div className='w-5 h-5 bg-sidebar-accent/80 rounded-full flex items-center justify-center text-xs'>
                        {group.avatar}
                      </div>
                      <span className='font-medium'>{group.name}</span>
                    </a>
                  </SidebarMenuButton>
                  <SidebarMenuBadge className='bg-sidebar-accent/60 text-sidebar-foreground/80 font-medium'>
                    {group.members}
                  </SidebarMenuBadge>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup> */}
      </SidebarContent>

      {/* Footer with Logout Button */}
      <SidebarFooter className='border-t border-purple-200/20 dark:border-sidebar-border/10 bg-sidebar/30 p-2 sm:p-4'>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={() => logoutUser()}
              className='h-9 sm:h-11 px-2 sm:px-4 text-xs sm:text-sm font-medium rounded-lg hover:bg-red-100/30 dark:hover:bg-destructive/10 hover:text-red-600 dark:hover:text-destructive transition-all'
            >
              <LogOut className='w-4 h-4 sm:w-5 sm:h-5' />
              <span>{t('footer.logout')}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
