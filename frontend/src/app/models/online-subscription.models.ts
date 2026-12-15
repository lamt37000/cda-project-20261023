/** Purpose of a single-use token sent by e-mail (table USER_TOKENS). */
export type UserTokenPurpose = 'ACTIVATION' | 'PASSWORD_RESET';

/** Lifetime of an account activation link. To be confirmed by the gym (issue). */
export const ACTIVATION_LINK_DAYS = 7;

/** Minimum age to register (US #62). */
export const MINIMUM_AGE = 16;

/**
 * E-mail that the server would send. There is no mail server yet: the confirmation page shows it
 * in a "simulated mailbox" so the journey can be tested end to end.
 */
export type SimulatedEmail =
  /** New customer: link to the "finish my registration" page. */
  | { kind: 'ACTIVATION'; link: string }
  /** The e-mail already belongs to a member: invitation to sign in. */
  | { kind: 'SIGN_IN' };

export type CheckoutRequest = { subscriptionId: number; email: string };

export type CheckoutResult = {
  email: string;
  /** Payment reference of the (simulated) provider. */
  paymentReference: string;
  simulatedEmail: SimulatedEmail;
};

/** What the activation page shows before the visitor fills in the form. */
export type ActivationDetails = { email: string; subscriptionName: string | null };

export type ActivationRequest = {
  token: string;
  lastName: string;
  firstName: string;
  /** ISO date `YYYY-MM-DD`. */
  dateOfBirth: string;
  password: string;
};

export type ActivationErrorReason = 'INVALID_TOKEN' | 'UNDER_MINIMUM_AGE';

export const ACTIVATION_ERROR_MESSAGES: Record<ActivationErrorReason, string> = {
  INVALID_TOKEN: 'Ce lien n’est plus valide : il a expiré ou a déjà servi.',
  UNDER_MINIMUM_AGE: `L’inscription est réservée aux personnes de ${MINIMUM_AGE} ans et plus. Contactez l’accueil de la salle pour le remboursement.`,
};

/** Age in whole years on `today` of a person born on `dateOfBirth` (ISO dates). */
export function ageOn(dateOfBirth: string, today: string): number {
  const [birthYear, birthMonthDay] = [dateOfBirth.slice(0, 4), dateOfBirth.slice(5, 10)];
  const [year, monthDay] = [today.slice(0, 4), today.slice(5, 10)];
  return Number(year) - Number(birthYear) - (monthDay < birthMonthDay ? 1 : 0);
}
