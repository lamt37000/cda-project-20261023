import { TestBed } from '@angular/core/testing';
import { AnalysisMock } from './analysis-mock';

describe('AnalysisMock', () => {
  let service: AnalysisMock;

  beforeEach(() => {
    service = TestBed.inject(AnalysisMock);
  });

  it('has no result before a request', () => {
    expect(service.result()).toBeNull();
  });

  it('provides a result after a request', () => {
    service.request();

    expect(service.result()?.sessionsCount).toBe(9);
    expect(service.result()?.recommendations.length).toBeGreaterThan(0);
  });
});
