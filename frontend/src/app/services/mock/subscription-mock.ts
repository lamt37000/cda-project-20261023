import { Service } from '@angular/core';
import { Subscription } from '../../models/subscription.models';
import { MockCrud } from './mock-crud';

const SUBSCRIPTIONS: Subscription[] = [
  {
    id: 1,
    code: 'ABO-Mois',
    name: 'Mensuel',
    description: 'Séances collectives incluses.',
    durationMonths: 1,
    price: 30,
    isActive: true,
  },
  {
    id: 2,
    code: 'ABO-3M',
    name: 'Trimestriel',
    description: 'Séances collectives incluses, sur trois mois.',
    durationMonths: 3,
    price: 80,
    isActive: true,
  },
  {
    id: 3,
    code: 'ABO-1AN',
    name: 'Annuel',
    description: 'Engagement de 12 mois.',
    durationMonths: 12,
    price: 120,
    isActive: true,
  },
];

@Service()
export class SubscriptionMock extends MockCrud<Subscription> {
  constructor() {
    super(SUBSCRIPTIONS);
  }
}
