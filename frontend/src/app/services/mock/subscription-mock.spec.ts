import { TestBed } from '@angular/core/testing';
import { SubscriptionMock } from './subscription-mock';

describe('SubscriptionMock', () => {
  let service: SubscriptionMock;

  beforeEach(() => {
    service = TestBed.inject(SubscriptionMock);
  });

  it('provides the subscription formulas', () => {
    expect(service.items().map((subscription) => subscription.code)).toEqual([
      'ABO-Mois',
      'ABO-3M',
      'ABO-1AN',
    ]);
  });

  it('updates a price', () => {
    const subscription = service.getById(1)!;

    service.update({ ...subscription, price: 35 });

    expect(service.getById(1)?.price).toBe(35);
  });
});
