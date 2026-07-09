import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

/**
 * DTO for creating a Stripe Identity verification session
 */
export class CreateVerificationSessionDto {
  @IsNotEmpty()
  @IsString()
  userId!: string;

  @IsOptional()
  @IsString()
  returnUrl?: string;
}

/**
 * Response DTO for verification session creation
 */
export class VerificationSessionResponseDto {
  verificationSessionId!: string;
  clientSecret!: string;
  url!: string;
  status!: string;
}

/**
 * DTO for verification session status check
 */
export class VerificationSessionStatusDto {
  sessionId!: string;
  status!: string;
  verifiedAt?: Date;
  lastError?: string;
}

/**
 * DTO for Stripe Identity webhook events
 */
export class StripeIdentityWebhookDto {
  @IsNotEmpty()
  @IsString()
  type!: string;

  @IsNotEmpty()
  data!: {
    object: {
      id: string;
      status: string;
      verified_outputs?: {
        dob?: {
          day: number;
          month: number;
          year: number;
        };
        first_name?: string;
        last_name?: string;
        id_number?: string;
      };
      last_error?: {
        code: string;
        reason: string;
      };
    };
  };
}
