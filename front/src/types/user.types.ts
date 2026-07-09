export interface UserWithVerification {
  identityVerified?: boolean;
  identityVerifiedAt?: Date | null;
  identityVerificationMethod?: string | null;
}
