export type PersonSubscriptionStatus = 'ACTIVE' | 'PENDING' | 'EXPIRED';

export type Subscription = {
  id: number;
  code: string;
  name: string;
  description: string;
  durationMonths: number;
  price: number;
  isActive: boolean;
};

export type PersonSubscription = {
  id: number;
  personId: number;
  subscriptionId: number;
  startDate: string;
  endDate: string;
  appliedPrice: number;
  status: PersonSubscriptionStatus;
};

export const PERSON_SUBSCRIPTION_STATUS_LABELS: Record<PersonSubscriptionStatus, string> = {
  ACTIVE: 'Actif',
  PENDING: 'En attente',
  EXPIRED: 'Expiré',
};
