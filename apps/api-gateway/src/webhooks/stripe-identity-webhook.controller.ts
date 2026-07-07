import {
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
  Post,
  RawBodyRequest,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { ClientProxy } from '@nestjs/microservices';
import { MICROSERVICE_TOKENS } from '@app/microservices';
import { firstValueFrom } from 'rxjs';

@Controller('webhooks/stripe/identity')
export class StripeIdentityWebhookController {
  private readonly logger = new Logger(StripeIdentityWebhookController.name);

  constructor(
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
  ) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async handleStripeWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() request: RawBodyRequest<Request>,
  ): Promise<{ received: boolean }> {
    this.logger.log('Received Stripe Identity webhook');

    if (!signature) {
      this.logger.error('No stripe-signature header found');
      throw new Error('Missing stripe-signature header');
    }

    const rawBody = request.rawBody;

    if (!rawBody) {
      this.logger.error('No raw body found in request');
      throw new Error('Missing raw body');
    }

    try {
      const result: unknown = await firstValueFrom(
        this.userService.send(
          { cmd: 'stripe_identity_webhook' },
          {
            signature,
            rawBody: rawBody.toString(),
          },
        ),
      );

      this.logger.log(
        `Webhook processed successfully: ${JSON.stringify(result)}`,
      );

      return { received: true };
    } catch (error) {
      this.logger.error('Webhook processing failed', error);
      throw error;
    }
  }
}
