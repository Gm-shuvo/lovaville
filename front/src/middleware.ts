import { NextRequest, NextResponse } from 'next/server';
import createIntlMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

const intlMiddleware = createIntlMiddleware(routing);

// Define protected routes and their requirements
// const routeConfig = {
//   // Public routes that don't require authentication
//   publicRoutes: [
//     '/',
//     '/login',
//     '/register',
//     '/unauthorized',
//     '/forgot-password',
//     '/reset-password',
//     '/about',
//     '/privacy',
//     '/terms',
//     '/api/health',
//   ],

//   // Routes that require authentication
//   protectedRoutes: [
//     '/dashboard',
//     '/profile',
//     '/settings',
//     '/posts',
//     '/friends',
//     '/messages',
//   ],

//   // Routes that require specific roles
//   roleBasedRoutes: {
//     '/admin': [UserRole.ADMIN],
//     '/admin/*': [UserRole.ADMIN],
//     '/moderator': [UserRole.ADMIN, UserRole.MODERATOR],
//     '/moderator/*': [UserRole.ADMIN, UserRole.MODERATOR],
//     '/users/manage': [UserRole.ADMIN],
//   },
// };

/**
 * Decode JWT token payload (server-side safe)
 */
// function decodeToken(token: string): Record<string, unknown> | null {
//   try {
//     const payload = token.split('.')[1];
//     return JSON.parse(Buffer.from(payload, 'base64').toString());
//   } catch (error) {
//     console.error('Failed to decode token:', error);
//     return null;
//   }
// }

/**
 * Check if token is expired
 */
// function isTokenExpired(token: string, bufferSeconds = 30): boolean {
//   const payload = decodeToken(token);
//   if (!payload || typeof payload.exp !== 'number') {
//     return true;
//   }

//   const currentTime = Math.floor(Date.now() / 1000);
//   return payload.exp < (currentTime + bufferSeconds);
// }

/**
 * Get user roles from token
 */
// function getRolesFromToken(token: string): UserRole[] {
//   const payload = decodeToken(token);
//   return (payload?.roles as UserRole[]) || [];
// }

/**
 * Check if user has any of the required roles
 */
// function hasAnyRole(userRoles: UserRole[], requiredRoles: UserRole[]): boolean {
//   return userRoles.some(role => requiredRoles.includes(role));
// }

/**
 * Check if route matches pattern (supports wildcards)
 */
// function matchesRoute(pathname: string, pattern: string): boolean {
//   if (pattern.endsWith('/*')) {
//     const basePath = pattern.slice(0, -2);
//     return pathname.startsWith(basePath);
//   }
//   return pathname === pattern;
// }

/**
 * Check if route is public
 */
// function isPublicRoute(pathname: string): boolean {
//   return routeConfig.publicRoutes.some(route => matchesRoute(pathname, route));
// }

/**
 * Check if route requires authentication
 */
// function requiresAuth(pathname: string): boolean {
//   return routeConfig.protectedRoutes.some(route => matchesRoute(pathname, route)) ||
//          Object.keys(routeConfig.roleBasedRoutes).some(route => matchesRoute(pathname, route));
// }

/**
 * Get required roles for a route
 */
// function getRequiredRoles(pathname: string): UserRole[] {
//   for (const [route, roles] of Object.entries(routeConfig.roleBasedRoutes)) {
//     if (matchesRoute(pathname, route)) {
//       return [...roles]; // Spread to ensure mutable array
//     }
//   }
//   return [];
// }

/**
 * Create redirect response with return URL
 */
// function createRedirect(url: string, request: NextRequest): NextResponse {
//   const redirectUrl = new URL(url, request.url);

//   // Add return URL for login redirects
//   if (url === '/login') {
//     redirectUrl.searchParams.set('redirect', request.nextUrl.pathname + request.nextUrl.search);
//   }

//   return NextResponse.redirect(redirectUrl);
// }

/**
 * Main middleware function
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Redirect invalid special character routes (SEO fix for GSC 404s)
  // Google crawls these invalid URLs, redirect them to homepage
  const invalidPatterns = [/[&$%#]/];
  if (invalidPatterns.some(pattern => pattern.test(pathname))) {
    return NextResponse.redirect(new URL('/', request.url), 308);
  }

  const intlResponse = intlMiddleware(request);
  if (intlResponse) return intlResponse;

  // Skip middleware for API routes, static files, and Next.js internals
  // if (
  //   pathname.startsWith('/api/') ||
  //   pathname.startsWith('/_next/') ||
  //   pathname.startsWith('/static/') ||
  //   pathname.includes('.') ||
  //   pathname === '/favicon.ico'
  // ) {
  //   return NextResponse.next();
  // }

  // Allow public routes
  // if (isPublicRoute(pathname)) {
  //   return NextResponse.next();
  // }

  // Get access token from auth store in localStorage
  // Note: This is a simplified approach. In production, you might want to use
  // a more sophisticated method or rely on client-side protection
  // const authHeader = request.headers.get('authorization');
  // let accessToken: string | null = null;

  // if (authHeader && authHeader.startsWith('Bearer ')) {
  //   accessToken = authHeader.split(' ')[1];
  // }

  // // If no token and route requires auth, redirect to login
  // if (!accessToken && requiresAuth(pathname)) {
  //   console.log(`🔒 No token found for protected route: ${pathname}`);
  //   return createRedirect('/login', request);
  // }

  // // If we have a token, validate it
  // if (accessToken) {
  //   // Check if token is expired
  //   if (isTokenExpired(accessToken)) {
  //     console.log(`⏰ Token expired for route: ${pathname}`);
  //     return createRedirect('/login', request);
  //   }

  //   // Check role requirements
  //   const requiredRoles = getRequiredRoles(pathname);
  //   if (requiredRoles.length > 0) {
  //     const userRoles = getRolesFromToken(accessToken);

  //     if (!hasAnyRole(userRoles, requiredRoles)) {
  //       console.log(`❌ Insufficient roles for route: ${pathname}`, {
  //         userRoles,
  //         requiredRoles,
  //       });
  //       return createRedirect('/unauthorized', request);
  //     }
  //   }
  // }

  // Add security headers
  const response = NextResponse.next();

  // Security headers
  // response.headers.set('X-Frame-Options', 'DENY');
  // response.headers.set('X-Content-Type-Options', 'nosniff');
  // response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  // response.headers.set('X-XSS-Protection', '1; mode=block');

  // // Add user info to headers for client-side access (optional)
  // if (accessToken) {
  //   const userRoles = getRolesFromToken(accessToken);
  //   response.headers.set('X-User-Roles', JSON.stringify(userRoles));
  // }

  return response;
}

// Configure which routes this middleware runs on
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|icons|.*\\..*$).*)',
  ],
};
