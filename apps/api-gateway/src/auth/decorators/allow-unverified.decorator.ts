import { SetMetadata } from '@nestjs/common';

/**
 * Decorator to allow unverified users to access a route
 * Use this on routes that should be accessible to users who haven't verified their identity yet
 *
 * @example
 * @Get('profile')
 * @AllowUnverified()
 * getProfile() {
 *   // This route can be accessed by both verified and unverified users
 * }
 */
export const AllowUnverified = () => SetMetadata('allowUnverified', true);
