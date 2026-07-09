import { IsEnum } from 'class-validator';
import { SubscriptionPlan } from '../../types/subscription.types';

/**
 * DTO for creating a checkout session from frontend
 * userId is added by the API Gateway from JWT token
 */
export class CreateCheckoutSessionRequestDto {
  @IsEnum(SubscriptionPlan)
  plan!: SubscriptionPlan;
}
