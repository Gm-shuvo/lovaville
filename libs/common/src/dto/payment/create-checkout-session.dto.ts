import { IsEnum, IsString } from 'class-validator';
import { SubscriptionPlan } from '../../types/subscription.types';

export class CreateCheckoutSessionDto {
  @IsEnum(SubscriptionPlan)
  plan!: SubscriptionPlan;

  @IsString()
  userId!: string;
}
