import { SubscriptionPlan } from '@app/common/types/subscription.types';

export {
  SubscriptionPlan,
  SubscriptionStatus,
} from '@app/common/types/subscription.types';
export type { ISubscription } from '@app/common/types/subscription.types';

export interface IPricingOption {
  id: SubscriptionPlan;
  name: string;
  price: number;
  duration: string;
  popular?: boolean;
  savings?: string;
}

export const PRICING_OPTIONS: IPricingOption[] = [
  {
    id: SubscriptionPlan.MONTHLY,
    name: 'Mensuel',
    price: 9.99,
    duration: 'par mois',
  },
  {
    id: SubscriptionPlan.QUARTERLY,
    name: '3 Mois',
    price: 26.99,
    duration: 'tous les 3 mois',
    popular: true,
    savings: 'Économisez 10%',
  },
  {
    id: SubscriptionPlan.YEARLY,
    name: 'Annuel',
    price: 100,
    duration: 'par an',
    savings: 'Économisez 17%',
  },
];
