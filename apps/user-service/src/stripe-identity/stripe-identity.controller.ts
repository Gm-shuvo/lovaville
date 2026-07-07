import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { USER_PATTERNS } from '@app/microservices';
import {
  CreateVerificationSessionDto,
  NotificationType,
  VerificationSessionResponseDto,
} from '@app/common';
import { StripeIdentityService } from './stripe-identity.service';

@Controller()
export class StripeIdentityController {
  private readonly logger = new Logger(StripeIdentityController.name);

  constructor(
    private readonly stripeIdentityService: StripeIdentityService,
  ) {}

  @MessagePattern(USER_PATTERNS.USER_CREATE_VERIFICATION_SESSION)
  async createVerificationSession(
    @Payload() dto: CreateVerificationSessionDto,
  ): Promise<VerificationSessionResponseDto> {
    this.logger.log(`Creating verification session for user: ${dto.userId}`);
    return await this.stripeIdentityService.createVerificationSession(dto);
  }

  @MessagePattern(USER_PATTERNS.USER_VERIFY_IDENTITY_SESSION)
  async verifySession(
    @Payload() payload: { sessionId: string },
  ): Promise<{ message: string; verified: boolean }> {
    this.logger.log(`Verifying session: ${payload.sessionId}`);
    return await this.stripeIdentityService.verifySession(payload.sessionId);
  }

  @MessagePattern({ cmd: 'stripe_identity_webhook' })
  async handleStripeWebhook(
    @Payload() payload: { signature: string; rawBody: string },
  ): Promise<{ success: boolean; userId?: string }> {
    this.logger.log('Processing Stripe Identity webhook');

    try {
      const event = this.stripeIdentityService.verifyWebhookSignature(
        payload.rawBody,
        payload.signature,
      );

      this.logger.log(`Webhook event type: ${event.type}`);

      if (event.type === 'identity.verification_session.verified') {
        const session = event.data.object;
        const result =
          await this.stripeIdentityService.processVerificationCompleted(
            session.id,
          );

        this.logger.log(
          `Verification completed for user: ${result.userId}, verified: ${result.verified}`,
        );

        return {
          success: true,
          userId: result.userId,
        };
      } else if (
        event.type === 'identity.verification_session.requires_input'
      ) {
        const session = event.data.object;
        const userId = session.metadata?.userId;

        this.logger.warn(
          `Verification session requires additional input for user: ${userId}`,
        );

        if (userId) {
          await this.stripeIdentityService.sendNotification(userId, {
            type: NotificationType.IDENTITY_REQUIRES_INPUT,
            title: 'Documents Unclear',
            message:
              'Your identity verification documents are not clear. Please submit new, clearer photos to complete your verification.',
          });
        }

        return { success: true };
      } else if (event.type === 'identity.verification_session.canceled') {
        const session = event.data.object;
        const userId = session.metadata?.userId;

        this.logger.warn(`Verification session was canceled for user: ${userId}`);

        if (userId) {
          await this.stripeIdentityService.sendNotification(userId, {
            type: NotificationType.IDENTITY_CANCELED,
            title: 'Verification Canceled',
            message:
              'Your identity verification was canceled. Please try again when you are ready.',
          });
        }

        return { success: true };
      }

      this.logger.log(`Unhandled webhook event type: ${event.type}`);
      return { success: true };
    } catch (error) {
      this.logger.error('Failed to process webhook', error);
      throw error;
    }
  }
}
