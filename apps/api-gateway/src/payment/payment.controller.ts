import {
  BaseResponseDto,
  CreateCheckoutSessionRequestDto,
  ISubscription,
  MicroserviceClient,
  SubscriptionResponseDto,
  VerifySessionDto,
} from '@app/common';
import { MICROSERVICE_TOKENS, PAYMENT_PATTERNS } from '@app/microservices';
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  RawBodyRequest,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { JwtGuard } from '../auth/guards/jwt/jwt.guard';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';

/**
 * Payment Controller for API Gateway
 *
 * This controller provides HTTP endpoints for Stripe payment integration.
 * All authenticated endpoints forward requests to the User microservice.
 */
@Controller('payment')
@UseGuards(JwtGuard)
export class PaymentController {
  private readonly microserviceClient = new MicroserviceClient();
  private readonly stripe: Stripe;

  constructor(
    @Inject(MICROSERVICE_TOKENS.USER_SERVICE)
    private readonly userService: ClientProxy,
    private readonly configService: ConfigService,
  ) {
    const stripeSecretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (!stripeSecretKey) {
      throw new Error('STRIPE_SECRET_KEY is not configured in API Gateway');
    }

    this.stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2025-09-30.clover',
    });
  }

  @Post('create-checkout-session')
  @HttpCode(HttpStatus.OK)
  async createCheckoutSession(
    @Body() dto: CreateCheckoutSessionRequestDto,
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ sessionId: string; url: string | null }>> {
    return await this.microserviceClient.sendAndWrap(
      this.userService,
      PAYMENT_PATTERNS.CREATE_CHECKOUT_SESSION,
      { ...dto, userId },
      { operation: 'create checkout session' },
    );
  }

  @Post('verify-session')
  @HttpCode(HttpStatus.OK)
  async verifySession(
    @Body() dto: VerifySessionDto,
    @CurrentUser('sub') _userId: string,
  ): Promise<BaseResponseDto<SubscriptionResponseDto>> {
    return await this.microserviceClient.sendAndWrap<SubscriptionResponseDto>(
      this.userService,
      PAYMENT_PATTERNS.VERIFY_PAYMENT_SESSION,
      dto,
      { operation: 'verify payment session' },
    );
  }

  @Get('status')
  @HttpCode(HttpStatus.OK)
  async getSubscriptionStatus(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<ISubscription>> {
    return await this.microserviceClient.sendAndWrap(
      this.userService,
      PAYMENT_PATTERNS.GET_SUBSCRIPTION_STATUS,
      { userId },
      { operation: 'get subscription status' },
    );
  }

  @Post('create-portal-session')
  @HttpCode(HttpStatus.OK)
  async createPortalSession(
    @CurrentUser('sub') userId: string,
  ): Promise<BaseResponseDto<{ url: string }>> {
    return await this.microserviceClient.sendAndWrap<{ url: string }>(
      this.userService,
      PAYMENT_PATTERNS.CREATE_PORTAL_SESSION,
      { userId },
      { operation: 'create customer portal session' },
    );
  }

  @Post('webhook')
  @Public()
  @HttpCode(HttpStatus.OK)
  async handleWebhook(
    @Headers('stripe-signature') signature: string,
    @Req() req: RawBodyRequest<Request>,
  ): Promise<{ success: boolean }> {
    const webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
    );

    if (!webhookSecret) {
      throw new BadRequestException('Webhook secret not configured');
    }

    let event: Stripe.Event;

    try {
      event = this.stripe.webhooks.constructEvent(
        req.rawBody as Buffer,
        signature,
        webhookSecret,
      );
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      throw new BadRequestException(`Webhook Error: ${error.message}`);
    }

    // Forward event to user-service
    await this.microserviceClient.sendAndWrap(
      this.userService,
      PAYMENT_PATTERNS.HANDLE_STRIPE_WEBHOOK,
      event,
      { operation: 'handle stripe webhook' },
    );

    return { success: true };
  }
}
