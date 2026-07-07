import { UserRole } from '../enums/user-role.enum';

export interface IJwtPayload {
  sub: string; // User ID
  email: string;
  roles: UserRole[];
  identityVerified: boolean; // Identity verification status
  iat?: number; // Issued At
  exp?: number; // Expiration Time
  jti?: string; // JWT ID
}
