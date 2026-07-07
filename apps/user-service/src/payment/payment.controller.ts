import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PaymentService } from './payment.service';
import { CreateCheckoutSessionDto, VerifySessionDto } from '@app/common';

@Controller()
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);

  constructor(private readonly paymentService: PaymentService) {}

  @MessagePattern({ cmd: 'create_checkout_session' })
  async createCheckoutSession(@Payload() dto: CreateCheckoutSessionDto) {
    this.logger.log(`Creating checkout session for user ${dto.userId}`);
    return this.paymentService.createCheckoutSession(dto);
  }

  @MessagePattern({ cmd: 'verify_payment_session' })
  async verifySession(@Payload() dto: VerifySessionDto) {
    this.logger.log(`Verifying payment session ${dto.sessionId}`);
    return this.paymentService.verifySession(dto);
  }

  @MessagePattern({ cmd: 'get_subscription_status' })
  async getSubscriptionStatus(@Payload() data: { userId: string }) {
    this.logger.log(`Getting subscription status for user ${data.userId}`);
    return this.paymentService.getSubscriptionStatus(data.userId);
  }

  @MessagePattern({ cmd: 'create_portal_session' })
  async createPortalSession(@Payload() data: { userId: string }) {
    this.logger.log(`Creating portal session for user ${data.userId}`);
    return this.paymentService.createPortalSession(data.userId);
  }

  @MessagePattern({ cmd: 'cancel_subscription' })
  async cancelSubscription(@Payload() data: { userId: string }) {
    this.logger.log(`Cancelling subscription for user ${data.userId}`);
    await this.paymentService.cancelSubscription(data.userId);
    return { success: true };
  }

  @MessagePattern({ cmd: 'handle_stripe_webhook' })
  async handleWebhook(@Payload() event: any) {
    this.logger.log(`Handling webhook event: ${event.type}`);
    await this.paymentService.handleWebhook(event);
    return { success: true };
  }
}
