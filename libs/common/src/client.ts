/**
 * Client-Side Exports Only
 *
 * This file exports only client-safe types, DTOs, interfaces, and enums
 * that can be safely imported in the frontend without causing build issues
 * with server-side dependencies like NestJS microservices.
 *
 * Use this instead of './index' in frontend code to avoid bundling
 * server-side dependencies that cause build failures.
 */

// DTO exports - All DTOs are client-safe as they only contain class definitions and validation decorators
export * from './dto/base-response.dto';
export * from './dto/notification';
export * from './dto/notification/notification-socket.dto';
export * from './dto/presence/user-presence.dto';
export * from './dto/session.dto';
export * from './dto/social/admin-video.dto';
export * from './dto/social/moderation.dto';
export * from './dto/social/social.dto';
export * from './dto/socket/socket-context.dto';
export * from './dto/upload/upload-request.dto';
export * from './dto/upload/upload-response.dto';
export * from './dto/user/admin-user-management.dto';
export * from './dto/user/auth.dto';
export * from './dto/user/create-user.dto';
export * from './dto/user/profile/profile.dto';
export * from './dto/user/profile/bio-approval.dto';
export * from './dto/user/update-user-request.dto';
export * from './dto/user/user-response.dto';

// Enum exports - All enums are client-safe
export * from './enums/user-role.enum';
export * from './enums/user-status.enum';

// Interface exports - All interfaces are client-safe (pure TypeScript types)
export * from './interfaces/auth-response.interface';
export * from './interfaces/jwt-payload.interface';
export * from './interfaces/socket-events.interface';
export * from './interfaces/user.interface';

// Profile related exports - Client-safe
export {
  CreateProfileDto,
  MessagePermission,
  ProfileResponseDto,
  UpdateProfileDto,
} from './dto/user/profile/profile.dto';

// Export Profile interface separately
export type { Profile } from './dto/user/profile/profile.dto';

// Type exports - Only client-safe types (exclude server-specific types)
export * from './types/messaging.types';
export * from './types/service-response.types';
export * from './types/social.types';

// Constants exports - Client-safe constants
export * from './constants/auth.constants';

// ============================================================================
// EXCLUDED FROM CLIENT BUILD (available in full index.ts for backend):
// ============================================================================
// - ./config/* (may contain server-side configurations)
// - ./filters/* (depend on @nestjs/common and @nestjs/microservices)
// - ./interceptors/* (depend on @nestjs/common)
// - ./types/exception.types (imports @nestjs/common HttpStatus)
// - ./types/microservice-client.types (uses RxJS Observable, server-specific)
// - ./utils/* (contain server-side microservice utilities)
// ============================================================================
