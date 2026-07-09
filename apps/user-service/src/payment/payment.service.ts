import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PrismaService } from '../database/prisma.service';
import {
  CreateCheckoutSessionDto,
  SubscriptionPlan,
  SubscriptionStatus,
  UserRole,
  VerifySessionDto,
} from '@app/common';
import { Prisma } from '../generated/prisma';

const SUBSCRIPTION_EXEMPT_ROLES = new Set<string>([
  UserRole.ADMIN,
  UserRole.MODERATOR,
]);

@Injectable()
export class PaymentService {
  private readonly stripe: Stripe;
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const stripeSecretKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (!stripeSecretKey) {
      throw new Error('STRIPE_SECRET_KEY is not configured');
    }

    this.stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2025-09-30.clover',
    });
  }

  async createCheckoutSession(dto: CreateCheckoutSessionDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    // Get or create Stripe customer
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await this.stripe.customers.create({
        email: user.email,
        metadata: { userId: user.id },
      });
      customerId = customer.id;

      await this.prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: customerId },
      });
    }

    // Get price ID based on plan
    const priceId = this.getPriceId(dto.plan);

    // Create checkout session
    const session = await this.stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: `${this.configService.get('FRONTEND_URL')}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${this.configService.get('FRONTEND_URL')}/payment/cancel`,
      metadata: {
        userId: user.id,
        plan: dto.plan,
      },
    });

    this.logger.log(
      `Created checkout session ${session.id} for user ${user.id}`,
    );

    return {
      sessionId: session.id,
      url: session.url,
    };
  }

  async verifySession(dto: VerifySessionDto) {
    const session = await this.stripe.checkout.sessions.retrieve(dto.sessionId);

    if (session.payment_status !== 'paid') {
      throw new BadRequestException('Payment not completed');
    }

    const userId = session.metadata?.userId;
    const plan = session.metadata?.plan as SubscriptionPlan;

    if (!userId || !plan) {
      throw new BadRequestException('Invalid session metadata');
    }

    // Get subscription details
    const subscription = (await this.stripe.subscriptions.retrieve(
      session.subscription as string,
    )) as Stripe.Subscription;

    // Get current period end from first subscription item
    const currentPeriodEnd = subscription.items?.data?.[0]?.current_period_end;

    // Update user subscription in database
    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data: {
        subscriptionStatus: SubscriptionStatus.ACTIVE,
        subscriptionPlan: plan,
        stripeSubscriptionId: subscription.id,
        currentPeriodEnd: currentPeriodEnd
          ? new Date(currentPeriodEnd * 1000)
          : undefined,
      },
    });

    this.logger.log(
      `Activated subscription ${subscription.id} for user ${userId}`,
    );

    return {
      subscription: {
        status: updatedUser.subscriptionStatus,
        plan: updatedUser.subscriptionPlan ?? undefined,
        currentPeriodEnd: updatedUser.currentPeriodEnd?.toISOString(),
        stripeCustomerId: updatedUser.stripeCustomerId ?? undefined,
        stripeSubscriptionId: updatedUser.stripeSubscriptionId ?? undefined,
      },
      message: 'Subscription activated successfully',
    };
  }

  async getSubscriptionStatus(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        subscriptionStatus: true,
        subscriptionPlan: true,
        currentPeriodEnd: true,
        stripeCustomerId: true,
        stripeSubscriptionId: true,
        roles: true,
      },
    });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    const isExemptFromSubscription = user.roles.some(role =>
      SUBSCRIPTION_EXEMPT_ROLES.has(role),
    );

    return {
      status: user.subscriptionStatus,
      plan: user.subscriptionPlan ?? undefined,
      currentPeriodEnd: user.currentPeriodEnd?.toISOString(),
      stripeCustomerId: user.stripeCustomerId ?? undefined,
      stripeSubscriptionId: user.stripeSubscriptionId ?? undefined,
      isExemptFromSubscription,
    };
  }

  async createPortalSession(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user?.stripeCustomerId) {
      throw new BadRequestException('No subscription found');
    }

    // Create Stripe Customer Portal session
    const session = await this.stripe.billingPortal.sessions.create({
      customer: user.stripeCustomerId,
      return_url: `${this.configService.get('FRONTEND_URL')}/settings`,
    });

    this.logger.log(`Created portal session for user ${userId}`);

    return { url: session.url };
  }

  async handleWebhook(event: Stripe.Event) {
    this.logger.log(`Processing webhook event: ${event.type}`);

    try {
      switch (event.type) {
        case 'checkout.session.completed':
          this.handleCheckoutCompleted(event.data.object);
          break;
        case 'customer.subscription.updated':
          await this.handleSubscriptionUpdated(event.data.object);
          break;
        case 'customer.subscription.deleted':
          await this.handleSubscriptionDeleted(event.data.object);
          break;
        case 'invoice.payment_failed':
          await this.handlePaymentFailed(event.data.object);
          break;
        default:
          this.logger.log(`Unhandled event type: ${event.type}`);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(`Error processing webhook: ${errorMessage}`, error);
      throw error;
    }
  }

  private handleCheckoutCompleted(session: Stripe.Checkout.Session): void {
    // Already handled in verifySession
    this.logger.log(
      `Checkout completed for session ${session.id} - handled by verifySession`,
    );
  }

  private async handleSubscriptionUpdated(subscription: Stripe.Subscription) {
    const user = await this.prisma.user.findFirst({
      where: { stripeSubscriptionId: subscription.id },
    });

    if (!user) return;

    const currentPeriodEnd = subscription.items?.data?.[0]?.current_period_end;
    const priceId = subscription.items?.data?.[0]?.price?.id;
    const plan = priceId ? this.getPlanFromPriceId(priceId) : null;

    const isActive =
      subscription.status === 'active' && !subscription.cancel_at_period_end;

    const updateData: Prisma.UserUpdateInput = {
      subscriptionStatus: isActive
        ? SubscriptionStatus.ACTIVE
        : SubscriptionStatus.EXPIRED,
      currentPeriodEnd: currentPeriodEnd
        ? new Date(currentPeriodEnd * 1000)
        : undefined,
      ...(plan && { subscriptionPlan: plan }),
    };

    await this.prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });

    this.logger.log(
      `Updated subscription ${subscription.id} for user ${user.id}`,
    );
  }

  private async handleSubscriptionDeleted(subscription: Stripe.Subscription) {
    const user = await this.prisma.user.findFirst({
      where: { stripeSubscriptionId: subscription.id },
    });

    if (!user) return;

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        subscriptionStatus: SubscriptionStatus.EXPIRED,
        subscriptionPlan: null,
        stripeSubscriptionId: null,
      },
    });

    this.logger.log(
      `Deleted subscription ${subscription.id} for user ${user.id}`,
    );
  }

  private async handlePaymentFailed(invoice: Stripe.Invoice) {
    const user = await this.prisma.user.findFirst({
      where: { stripeCustomerId: invoice.customer as string },
    });

    if (!user) return;

    this.logger.warn(`Payment failed for user ${user.id}`);
  }

  private getPriceId(plan: SubscriptionPlan): string {
    const priceIds = {
      [SubscriptionPlan.MONTHLY]: this.configService.get<string>(
        'STRIPE_PRICE_MONTHLY',
      ),
      [SubscriptionPlan.QUARTERLY]: this.configService.get<string>(
        'STRIPE_PRICE_QUARTERLY',
      ),
      [SubscriptionPlan.YEARLY]: this.configService.get<string>(
        'STRIPE_PRICE_YEARLY',
      ),
    };

    const priceId = priceIds[plan];
    if (!priceId) {
      throw new BadRequestException(`Invalid plan: ${plan}`);
    }

    return priceId;
  }

  /**
   * Get subscription plan from Stripe price ID
   */
  private getPlanFromPriceId(priceId: string): SubscriptionPlan | null {
    const priceMonthly = this.configService.get<string>('STRIPE_PRICE_MONTHLY');
    const priceQuarterly = this.configService.get<string>(
      'STRIPE_PRICE_QUARTERLY',
    );
    const priceYearly = this.configService.get<string>('STRIPE_PRICE_YEARLY');

    if (priceId === priceMonthly) {
      return SubscriptionPlan.MONTHLY;
    }
    if (priceId === priceQuarterly) {
      return SubscriptionPlan.QUARTERLY;
    }
    if (priceId === priceYearly) {
      return SubscriptionPlan.YEARLY;
    }

    this.logger.warn(`Unknown price ID: ${priceId}`);
    return null;
  }

  async cancelSubscription(userId: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        stripeSubscriptionId: true,
        subscriptionStatus: true,
      },
    });

    if (!user) {
      this.logger.warn(
        `User ${userId} not found for subscription cancellation`,
      );
      return;
    }

    if (!user.stripeSubscriptionId) {
      this.logger.log(`User ${userId} has no active subscription to cancel`);
      return;
    }

    try {
      await this.stripe.subscriptions.cancel(user.stripeSubscriptionId);

      await this.prisma.user.update({
        where: { id: userId },
        data: {
          subscriptionStatus: SubscriptionStatus.EXPIRED,
          stripeSubscriptionId: null,
          subscriptionPlan: null,
          currentPeriodEnd: null,
        },
      });

      this.logger.log(`Cancelled subscription for user ${userId}`);
    } catch (error) {
      this.logger.error(
        `Failed to cancel subscription for user ${userId}: ${error.message}`,
        error,
      );
      throw error;
    }
  }
}
