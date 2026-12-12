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

/** Average month: 30 days → 1 month, 90 → 3, 365 → 12. */
const DAYS_PER_MONTH = 365.25 / 12;

/** A plan as shown to visitors: duration in months and price per month. */
export type PlanOffer = Subscription & {
  /** Duration rounded to whole months (at least 1). */
  months: number;
  monthlyPrice: number;
};

export function toPlanOffer(plan: Subscription): PlanOffer {
  const months = Math.max(1, Math.round(plan.durationDays / DAYS_PER_MONTH));
  return { ...plan, months, monthlyPrice: plan.price / months };
}

/** Digits for the currency pipe: none for round prices (30 €), two otherwise (26,67 €). */
export function priceDigits(amount: number): string {
  return Number.isInteger(Math.round(amount * 100) / 100) ? '1.0-0' : '1.2-2';
}

/** What a plan saves compared with paying the shortest plan for as long. */
export type PlanSaving = {
  amount: number;
  /** Share of the full price saved, between 0 and 1. */
  rate: number;
  /** Shortest plan the saving is computed against, e.g. "Mensuel". */
  referenceName: string;
};

/**
 * Saving of `offer` compared with the shortest plan paid month after month for the same number
 * of months (e.g. Annuel 120 € against 12 × Mensuel 30 € = 360 €: 240 € saved). `null` for the
 * shortest plan itself or when the plan is not cheaper.
 */
export function savingOf(offer: PlanOffer, offers: readonly PlanOffer[]): PlanSaving | null {
  const reference = offers.reduce<PlanOffer | null>(
    (shortest, candidate) =>
      !shortest || candidate.months < shortest.months ? candidate : shortest,
    null,
  );
  if (!reference || offer.months <= reference.months) {
    return null;
  }
  const fullPrice = reference.monthlyPrice * offer.months;
  const amount = Math.round((fullPrice - offer.price) * 100) / 100;
  return amount > 0 ? { amount, rate: amount / fullPrice, referenceName: reference.name } : null;
}
