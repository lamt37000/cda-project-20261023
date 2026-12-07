import { TestBed } from '@angular/core/testing';
import { BookingMock } from './booking-mock';
import { SessionMock } from './session-mock';

describe('SessionMock', () => {
  let service: SessionMock;

  beforeEach(() => {
    service = TestBed.inject(SessionMock);
  });

  it('provides sessions', () => {
    expect(service.items().length).toBeGreaterThan(0);
  });

  it('counts the remaining places', () => {
    expect(service.remainingPlaces(1)).toBe(10);
    expect(service.remainingPlaces(3)).toBe(0);
    expect(service.remainingPlaces(999)).toBe(0);
  });

  it('frees a place when a booking is cancelled', () => {
    TestBed.inject(BookingMock).cancel(1);

    expect(service.remainingPlaces(1)).toBe(11);
  });
});
