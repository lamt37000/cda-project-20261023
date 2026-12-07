import { TestBed } from '@angular/core/testing';
import { PaymentMock } from './payment-mock';

describe('PaymentMock', () => {
  let service: PaymentMock;

  beforeEach(() => {
    service = TestBed.inject(PaymentMock);
  });

  it('provides payments', () => {
    expect(service.items().length).toBeGreaterThan(0);
  });

  it('lists the payments of a person', () => {
    const payments = service.forPerson(1);

    expect(payments.length).toBeGreaterThan(0);
    expect(payments.every((payment) => payment.personId === 1)).toBe(true);
  });
});
