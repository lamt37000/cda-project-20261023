export type PaymentStatus = 'TO_INITIATE' | 'PENDING' | 'PAID' | 'FAILED';
export type PaymentMethod = 'CARD' | 'TRANSFER';

export type Payment = {
  id: number;
  personId: number;
  personSubscriptionId: number;
  amount: number;
  currency: string;
  method: PaymentMethod;
  paymentDate: string;
  status: PaymentStatus;
  externalReference: string;
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  TO_INITIATE: 'À initier',
  PENDING: 'En attente',
  PAID: 'Payé',
  FAILED: 'Échoué',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CARD: 'Carte bancaire',
  TRANSFER: 'Virement',
};

/** One line of the payments list (page « Finances »). */
export type PaymentListItem = {
  id: number;
  /** ISO date (`yyyy-MM-dd`), null when the payment is not made yet. */
  paymentDate: string | null;
  subscriptionCode: string;
  personId: number;
  memberName: string;
  amount: number;
  status: PaymentStatus;
};

/** `newest`: most recent payments first; `oldest`: oldest payments first. */
export type PaymentOrder = 'newest' | 'oldest';

/** Search criteria of the payments list. An empty filter keeps every payment. */
export type PaymentSearch = {
  order: PaymentOrder;
  /** Only the payments with this status. */
  status?: PaymentStatus | '';
  /** Only the payments made on this day (ISO date `yyyy-MM-dd`). */
  date?: string;
  /** Text looked for in the first and last name of the member. */
  member?: string;
  /** 1-based page number. */
  page: number;
  pageSize: number;
};
