import { Service } from '@angular/core';
import { Payment } from '../../models/payment.models';
import { MockCrud } from './mock-crud';

const PAYMENTS: Payment[] = [
  {
    id: 1,
    personId: 1,
    personSubscriptionId: 1,
    amount: 30,
    currency: 'EUR',
    method: 'CARD',
    paymentDate: '2026-11-01',
    status: 'PAID',
    externalReference: 'pay-0001',
  },
  {
    id: 2,
    personId: 9,
    personSubscriptionId: 5,
    amount: 30,
    currency: 'EUR',
    method: 'CARD',
    paymentDate: '2026-11-02',
    status: 'PENDING',
    externalReference: 'pay-0002',
  },
  {
    id: 3,
    personId: 4,
    personSubscriptionId: 2,
    amount: 120,
    currency: 'EUR',
    method: 'TRANSFER',
    paymentDate: '2026-01-15',
    status: 'PAID',
    externalReference: 'pay-0003',
  },
  {
    id: 4,
    personId: 8,
    personSubscriptionId: 4,
    amount: 30,
    currency: 'EUR',
    method: 'CARD',
    paymentDate: '2026-11-04',
    status: 'PAID',
    externalReference: '123abc',
  },
  {
    id: 5,
    personId: 5,
    personSubscriptionId: 3,
    amount: 80,
    currency: 'EUR',
    method: 'CARD',
    paymentDate: '2026-06-01',
    status: 'FAILED',
    externalReference: 'pay-0005',
  },
];

@Service()
export class PaymentMock extends MockCrud<Payment> {
  constructor() {
    super(PAYMENTS);
  }

  forPerson(personId: number): Payment[] {
    return this.items().filter((payment) => payment.personId === personId);
  }
}
