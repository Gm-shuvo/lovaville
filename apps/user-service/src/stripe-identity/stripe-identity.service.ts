import {
  CreateVerificationSessionDto,
  MicroserviceClient,
  NotificationType,
  VerificationSessionResponseDto
} from '@app/common';
import { MICROSERVICE_TOKENS, NOTIFICATION_PATTERNS } from '@app/microservices';
import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientProxy } from '@nestjs/microservices';
import Stripe from 'stripe';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class StripeIdentityService {
  private readonly logger = new Logger(StripeIdentityService.name);
  private readonly microserviceClient = new MicroserviceClient();
  private stripe: Stripe;

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    @Inject(MICROSERVICE_TOKENS.NOTIFICATION_SERVICE)
    private readonly notificationService: ClientProxy,
  ) {
    const stripeSecretKey = this.configService.get<string>('STRIPE_SECRET_KEY');

    if (!stripeSecretKey) {
      throw new Error('STRIPE_SECRET_KEY is not configured');
    }

    this.stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2025-09-30.clover',
    });

    this.logger.log('Stripe Identity Service initialized');
  }

  /**
   * Create a verification session for identity verification
   */
  async createVerificationSession(
    dto: CreateVerificationSessionDto,
  ): Promise<VerificationSessionResponseDto> {
    this.logger.log(`Creating verification session for user: ${dto.userId}`);

    try {
      const user = await this.prisma.user.findUnique({
        where: { id: dto.userId },
      });

      if (!user) {
        throw new BadRequestException('User not found');
      }

      if (user.identityVerified) {
        throw new BadRequestException('User is already verified');
      }

      const frontendUrl = this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
      const profileReturnUrl = `${frontendUrl}/profile/${user.slug}?from_verification=true`;

      const session = await this.stripe.identity.verificationSessions.create({
        type: 'document',
        metadata: {
          userId: dto.userId,
          userEmail: user.email,
        },
        options: {
          document: {
            require_matching_selfie: true,
            require_live_capture: true,
          },
        },
        return_url: profileReturnUrl,
      });

      this.logger.log(
        `Verification session created: ${session.id} for user ${dto.userId}`,
      );

      return {
        verificationSessionId: session.id,
        clientSecret: session.client_secret ?? '',
        url: session.url ?? '',
        status: session.status,
      };
    } catch (error) {
      this.logger.error(
        `Failed to create verification session for user ${dto.userId}`,
        error,
      );
      throw error;
    }
  }

  /**
   * Verify session after Stripe redirect (similar to payment verification)
   */
  async verifySession(
    sessionId: string,
  ): Promise<{ message: string; verified: boolean }> {
    this.logger.log(`Verifying session: ${sessionId}`);

    try {
      const session =
        await this.stripe.identity.verificationSessions.retrieve(sessionId, {
          expand: ['verified_outputs'],
        });

      const userId = session.metadata?.userId;

      if (!userId) {
        throw new BadRequestException('Invalid session');
      }

      const verified = session.status === 'verified';

      if (verified) {
        // Update user if verified
        await this.prisma.user.update({
          where: { id: userId },
          data: {
            identityVerified: true,
            identityVerifiedAt: new Date(),
            identityVerificationMethod: 'stripe_identity',
            updatedAt: new Date(),
          },
        });

        this.logger.log(`User ${userId} identity verified successfully`);

        return {
          message: 'Identity verified successfully!',
          verified: true,
        };
      } else if (session.status === 'processing' || session.status === 'requires_input') {
        return {
          message: 'Verification is still processing. Please check back later.',
          verified: false,
        };
      } else {
        return {
          message: session.last_error?.reason ?? 'Verification failed. Please try again.',
          verified: false,
        };
      }
    } catch (error) {
      this.logger.error(`Failed to verify session: ${sessionId}`, error);
      throw error;
    }
  }

  /**
   * Calculate age from date of birth
   */
  private calculateAge(dateOfBirth: Date): number {
    const today = new Date();
    let age = today.getFullYear() - dateOfBirth.getFullYear();
    const monthDiff = today.getMonth() - dateOfBirth.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())
    ) {
      age--;
    }

    return age;
  }

  /**
   * Process verification session completion (called by webhook)
   */
  async processVerificationCompleted(
    sessionId: string,
  ): Promise<{ userId: string; verified: boolean; age?: number; reason?: string }> {
    this.logger.log(`Processing verification completion: ${sessionId}`);

    try {
      const session =
        await this.stripe.identity.verificationSessions.retrieve(sessionId, {
          expand: ['verified_outputs'],
        });

      const userId = session.metadata?.userId;

      if (!userId) {
        this.logger.error(
          `No userId found in session metadata: ${sessionId}`,
        );
        throw new BadRequestException('Invalid session metadata');
      }

      const verified = session.status === 'verified';

      if (verified) {
        // Extract verified data from Stripe Identity
        const verifiedOutputs = session.verified_outputs as Stripe.Identity.VerificationSession.VerifiedOutputs | null;

        if (!verifiedOutputs) {
          this.logger.error(`No verified_outputs found for session: ${sessionId}`);
          throw new BadRequestException('No verified outputs available');
        }

        // Extract date of birth
        const dob = verifiedOutputs.dob;
        let dateOfBirth: Date | undefined;
        let age: number | undefined;

        if (dob?.year && dob.month && dob.day) {
          dateOfBirth = new Date(dob.year, dob.month - 1, dob.day);
          age = this.calculateAge(dateOfBirth);

          this.logger.log(`Extracted DOB: ${dateOfBirth.toISOString()}, Age: ${age}`);

          // Check age requirement (>= 18 years)
          if (age < 18) {
            this.logger.warn(
              `User ${userId} verification rejected: age ${age} is below 18 years requirement`,
            );

            // Update user with rejection reason
            await this.prisma.user.update({
              where: { id: userId },
              data: {
                identityVerified: false,
                updatedAt: new Date(),
              },
            });

            // Send notification about age requirement not met
            try {
              await this.microserviceClient.sendAndUnwrap(
                this.notificationService,
                NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
                {
                  userId,
                  type: NotificationType.IDENTITY_REJECTED,
                  title: 'Verification Failed',
                  message: 'Your identity verification was rejected because you must be at least 18 years old to use this platform.',
                },
                { operation: 'create identity rejected notification' },
              );
              this.logger.log(`Age rejection notification sent to user ${userId}`);
            } catch (notificationError) {
              this.logger.error(`Failed to send age rejection notification to user ${userId}`, notificationError);
            }

            return {
              userId,
              verified: false,
              age,
              reason: 'age_requirement_not_met',
            };
          }
        } else {
          this.logger.warn(`No DOB found in verified_outputs for session: ${sessionId}`);
        }

        // Extract gender/sex
        const sex = verifiedOutputs.sex;
        const gender = sex ? String(sex).toLowerCase() : undefined;

        this.logger.log(`Extracted gender: ${gender}`);

        // Update user with verified data
        await this.prisma.user.update({
          where: { id: userId },
          data: {
            identityVerified: true,
            identityVerifiedAt: new Date(),
            identityVerificationMethod: 'stripe_identity',
            dateOfBirth,
            gender,
            updatedAt: new Date(),
          },
        });

        this.logger.log(
          `User ${userId} identity verified successfully via Stripe Identity (Age: ${age}, Gender: ${gender})`,
        );

        // Send real-time notification to user
        try {
          await this.microserviceClient.sendAndUnwrap(
            this.notificationService,
            NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
            {
              userId,
              type: NotificationType.IDENTITY_VERIFIED,
              title: 'Identity Verified',
              message: 'Your identity has been successfully verified! You can now access all features.',
            },
            { operation: 'create identity verified notification' },
          );
          this.logger.log(`Notification sent to user ${userId} for identity verification`);
        } catch (notificationError) {
          this.logger.error(`Failed to send notification to user ${userId}`, notificationError);
        }

        return {
          userId,
          verified: true,
          age,
        };
      } else {
        this.logger.warn(
          `Verification session ${sessionId} completed but not verified. Status: ${session.status}`,
        );

        return {
          userId,
          verified: false,
          reason: session.last_error?.reason ?? 'verification_failed',
        };
      }
    } catch (error) {
      this.logger.error(
        `Failed to process verification completion: ${sessionId}`,
        error,
      );
      throw error;
    }
  }

  /**
   * Send notification to user
   */
  async sendNotification(
    userId: string,
    notification: { type: NotificationType; title: string; message: string },
  ): Promise<void> {
    try {
      await this.microserviceClient.sendAndUnwrap(
        this.notificationService,
        NOTIFICATION_PATTERNS.NOTIFICATION_CREATE,
        {
          userId,
          type: notification.type,
          title: notification.title,
          message: notification.message,
        },
        { operation: `create ${notification.type} notification` },
      );
      this.logger.log(
        `Notification sent to user ${userId}: ${notification.type}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send notification to user ${userId}`,
        error,
      );
    }
  }

  /**
   * Verify webhook signature
   */
  verifyWebhookSignature(
    payload: string | Buffer,
    signature: string,
  ): Stripe.Event {
    const webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET_IDENTITY',
    );

    if (!webhookSecret) {
      throw new Error('STRIPE_WEBHOOK_SECRET_IDENTITY is not configured');
    }

    try {
      return this.stripe.webhooks.constructEvent(
        payload,
        signature,
        webhookSecret,
      );
    } catch (error) {
      this.logger.error('Webhook signature verification failed', error);
      throw new BadRequestException('Invalid webhook signature');
    }
  }
}
