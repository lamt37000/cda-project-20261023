import {
  ActivationDetails,
  ActivationErrorReason,
  ActivationRequest,
  CheckoutRequest,
  CheckoutResult,
  SimulatedEmail,
} from '../../../models/online-subscription.models';

/** Thrown by `activate` when the link cannot be used or the person is too young. */
export class ActivationError extends Error {
  constructor(readonly reason: ActivationErrorReason) {
    super(`Activation refused: ${reason}`);
    this.name = 'ActivationError';
  }
}

/**
 * Online subscription from the public page: pay with an e-mail only, then finish the registration
 * with the link received by e-mail. Components inject this class; `provideSqlData()` /
 * `provideApiData()` choose the implementation.
 */
export abstract class OnlineSubscriptionService {
  /**
   * Records a paid subscription for the e-mail and "sends" the e-mail: an activation link for a
   * new customer, an invitation to sign in for an existing member.
   * In production the payment is confirmed by the provider's signed webhook, never by the browser.
   */
  abstract checkout(request: CheckoutRequest): Promise<CheckoutResult>;

  /**
   * Sends a new activation link and invalidates the previous ones. Resolves to `null` when there is
   * nothing to activate for this e-mail; the page shows the same message in every case.
   */
  abstract resendActivation(email: string): Promise<SimulatedEmail | null>;

  /** `undefined` when the token is unknown, expired or already used. */
  abstract getActivation(token: string): Promise<ActivationDetails | undefined>;

  /**
   * Creates the member account, activates the pending subscription and uses up the token.
   * Rejects with `ActivationError`.
   */
  abstract activate(request: ActivationRequest): Promise<void>;
}
