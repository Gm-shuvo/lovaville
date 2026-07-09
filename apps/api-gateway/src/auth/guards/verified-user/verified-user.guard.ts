import { IJwtPayload } from '@app/common';
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

/**
 * Guard to check if user has verified their identity
 * Used to protect routes that require identity verification (Stripe Identity, Video Call, etc.)
 */
@Injectable()
export class VerifiedUserGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Check if route is marked as allowing unverified users
    const allowUnverified = this.reflector.getAllAndOverride<boolean>('allowUnverified', [
      context.getHandler(),
      context.getClass(),
    ]);

    if (allowUnverified) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{ user?: IJwtPayload }>();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('Authentication required');
    }

    if (!user.identityVerified) {
      throw new ForbiddenException(
        'Identity verification required. Please verify your identity to access this feature.',
      );
    }

    return true;
  }
}
