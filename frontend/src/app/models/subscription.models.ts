export type PersonSubscriptionStatus = 'ACTIVE' | 'PENDING' | 'EXPIRED';

export type Subscription = {
  id: number;
  code: string;
  name: string;
  description: string;
  durationDays: number;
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

/** Data sent to create or update a subscription. */
export type SubscriptionInput = Omit<Subscription, 'id'>;

export type SubscriptionSearch = {
  /** 1-based page number. */
  page: number;
  pageSize: number;
  /** Only the subscriptions offered to members (`isActive`), e.g. on the public page. */
  activeOnly?: boolean;
};
