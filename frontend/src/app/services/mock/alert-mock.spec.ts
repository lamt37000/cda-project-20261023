import { TestBed } from '@angular/core/testing';
import { AlertMock } from './alert-mock';

describe('AlertMock', () => {
  it('provides the dashboard alerts', () => {
    const service = TestBed.inject(AlertMock);

    expect(service.alerts().length).toBe(3);
    expect(service.alerts()[0].level).toBe('WARNING');
  });
});
