import { Service } from '@angular/core';
import { PersonSubscription } from '../../models/subscription.models';
import { MockCrud } from './mock-crud';

const PERSON_SUBSCRIPTIONS: PersonSubscription[] = [
  {
    id: 1,
    personId: 1,
    subscriptionId: 1,
    startDate: '2026-11-01',
    endDate: '2026-12-01',
    appliedPrice: 30,
    status: 'ACTIVE',
  },
  {
    id: 2,
    personId: 4,
    subscriptionId: 3,
    startDate: '2026-01-15',
    endDate: '2027-01-15',
    appliedPrice: 120,
    status: 'ACTIVE',
  },
  {
    id: 3,
    personId: 5,
    subscriptionId: 2,
    startDate: '2026-06-01',
    endDate: '2026-09-01',
    appliedPrice: 80,
    status: 'EXPIRED',
  },
  {
    id: 4,
    personId: 8,
    subscriptionId: 1,
    startDate: '2026-11-04',
    endDate: '2026-12-04',
    appliedPrice: 30,
    status: 'ACTIVE',
  },
  {
    id: 5,
    personId: 9,
    subscriptionId: 1,
    startDate: '2026-11-02',
    endDate: '2026-12-02',
    appliedPrice: 30,
    status: 'PENDING',
  },
];

@Service()
export class PersonSubscriptionMock extends MockCrud<PersonSubscription> {
  constructor() {
    super(PERSON_SUBSCRIPTIONS);
  }

  forPerson(personId: number): PersonSubscription[] {
    return this.items().filter((subscription) => subscription.personId === personId);
  }

  currentFor(personId: number): PersonSubscription | undefined {
    return this.forPerson(personId).find((subscription) => subscription.status === 'ACTIVE');
  }
}
