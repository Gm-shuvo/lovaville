// Configuration exports
export * from './config';

// DTO exports
export * from './dto/base-response.dto';
export * from './dto/cities';
export * from './dto/messaging/messaging.dto';
export * from './dto/notification';
export * from './dto/notification/notification-socket.dto';
export * from './dto/payment';
export * from './dto/presence/user-presence.dto';
export * from './dto/session.dto';
export * from './dto/social';
export * from './dto/social/moderation.dto';
export * from './dto/social/rating.dto';
export * from './dto/social/social.dto';
export * from './dto/socket/socket-context.dto';
export * from './dto/upload/upload-request.dto';
export * from './dto/upload/upload-response.dto';
export * from './dto/user/admin-user-management.dto';
export * from './dto/user/auth.dto';
export * from './dto/auth/verify-email.dto';
export * from './dto/auth/password-reset.dto';
export * from './dto/user/create-user.dto';
export * from './dto/user/photo/photo.dto';
export * from './dto/user/profile/profile.dto';
export * from './dto/user/profile/bio-approval.dto';
export * from './dto/user/profile/profile-report.dto';
export * from './dto/user/relationship-tag.dto';
export * from './dto/user/update-user-request.dto';
export * from './dto/user/user-response.dto';
export * from './dto/user/delete-account.dto';
export * from './dto/user/identity-verification.dto';
export * from './dto/user/stripe-identity.dto';

// Enum exports
export * from './enums/user-role.enum';
export * from './enums/user-status.enum';
export * from './enums/identity-verification-method.enum';

// Interface exports
export * from './interfaces/auth-response.interface';
export * from './interfaces/jwt-payload.interface';
export * from './interfaces/socket-events.interface';
export * from './interfaces/user.interface';

// Profile related exports
export type {
  CreateProfileDto,
  Profile,
  ProfileResponseDto,
  UpdateProfileDto,
} from './dto/user/profile/profile.dto';
export { MessagePermission } from './dto/user/profile/profile.dto';

// Filter exports
export * from './filters/all-exceptions.filter';
export * from './filters/microservice-exception.filter';

// Interceptor exports
export * from './interceptors/response.interceptor';

// Type exports
export * from './types/exception.types';
export * from './types/microservice-client.types';
export * from './types/service-response.types';
export * from './types/subscription.types';

// Utility exports
export * from './utils/microservice-client.util';

// Constants exports
export * from './constants/auth.constants';
