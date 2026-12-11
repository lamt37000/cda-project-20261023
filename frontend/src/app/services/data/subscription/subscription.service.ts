import { Page } from '../../../models/page.models';
import {
  Subscription,
  SubscriptionInput,
  SubscriptionSearch,
} from '../../../models/subscription.models';

/** Thrown by `create` / `update` when another subscription already uses the code (case ignored). */
export class DuplicateSubscriptionCodeError extends Error {
  constructor(readonly code: string) {
    super(`Subscription code ${code} is already used`);
    this.name = 'DuplicateSubscriptionCodeError';
  }
}

/**
 * Subscriptions (formules d'abonnement) data access. Components inject this class;
 * `provideSqlData()` / `provideApiData()` choose the implementation.
 */
export abstract class SubscriptionService {
  /** One page of the subscriptions, sorted by duration, with the total count. */
  abstract search(criteria: SubscriptionSearch): Promise<Page<Subscription>>;
  abstract getById(id: number): Promise<Subscription | undefined>;
  /** Rejects with `DuplicateSubscriptionCodeError` when the code is already used. */
  abstract create(data: SubscriptionInput): Promise<Subscription>;
  /** Only the given fields change. Rejects with `DuplicateSubscriptionCodeError` like `create`. */
  abstract update(id: number, changes: Partial<SubscriptionInput>): Promise<Subscription>;
}
