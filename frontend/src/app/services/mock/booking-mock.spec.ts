import { TestBed } from '@angular/core/testing';
import { BookingMock } from './booking-mock';

describe('BookingMock', () => {
  let service: BookingMock;

  beforeEach(() => {
    service = TestBed.inject(BookingMock);
  });

  it('lists the bookings of a person and of a session', () => {
    expect(service.forPerson(1).every((booking) => booking.personId === 1)).toBe(true);
    expect(service.forSession(3).every((booking) => booking.sessionId === 3)).toBe(true);
  });

  it('books a session', () => {
    const booking = service.book(2, 4);

    expect(booking.status).toBe('CONFIRMED');
    expect(service.forPerson(2)).toContain(booking);
  });

  it('cancels a booking', () => {
    service.cancel(1);

    const booking = service.getById(1);
    expect(booking?.status).toBe('CANCELLED');
    expect(booking?.cancellationDate).not.toBeNull();
  });
});
