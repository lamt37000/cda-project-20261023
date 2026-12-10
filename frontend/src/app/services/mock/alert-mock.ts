import { Service, signal } from '@angular/core';
import { Alert } from '../../models/alert.models';

@Service()
export class AlertMock {
  readonly alerts = signal<readonly Alert[]>([
    {
      id: 1,
      level: 'WARNING',
      category: 'MAINTENANCE',
      message: 'Maintenance prévue le 25/04',
    },
    {
      id: 2,
      level: 'WARNING',
      category: 'SUBSCRIPTION_EXPIRING',
      message: 'Un abonnement expire dans 3 jours',
    },
    {
      id: 3,
      level: 'INFO',
      category: 'NEW_REGISTRATION',
      message: 'Nouvelle inscription',
    },
  ]).asReadonly();
}
