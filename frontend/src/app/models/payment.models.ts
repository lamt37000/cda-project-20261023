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
