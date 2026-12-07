import { TestBed } from '@angular/core/testing';
import { PersonSubscriptionMock } from './person-subscription-mock';

describe('PersonSubscriptionMock', () => {
  let service: PersonSubscriptionMock;

  beforeEach(() => {
    service = TestBed.inject(PersonSubscriptionMock);
  });

  it('lists the subscriptions of a person', () => {
    const subscriptions = service.forPerson(1);

    expect(subscriptions.length).toBeGreaterThan(0);
    expect(subscriptions.every((subscription) => subscription.personId === 1)).toBe(true);
  });

  it('finds the active subscription of a person', () => {
    expect(service.currentFor(1)?.status).toBe('ACTIVE');
    expect(service.currentFor(5)).toBeUndefined();
  });
});
