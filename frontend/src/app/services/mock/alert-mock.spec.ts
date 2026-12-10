import { TestBed } from '@angular/core/testing';
import { AlertMock } from './alert-mock';

describe('AlertMock', () => {
  it('provides the Dashboard alerts', () => {
    const service = TestBed.inject(AlertMock);

    expect(service.alerts().length).toBe(3);
    expect(service.alerts()[0].level).toBe('WARNING');
    expect(service.alerts().map((alert) => alert.category)).toEqual([
      'MAINTENANCE',
      'SUBSCRIPTION_EXPIRING',
      'NEW_REGISTRATION',
    ]);
  });
});
