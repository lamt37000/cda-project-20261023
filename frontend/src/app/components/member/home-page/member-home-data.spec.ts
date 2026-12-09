import { TestBed } from '@angular/core/testing';
import { BookingMock } from '../../../services/mock/booking-mock';
import { MemberHomeData } from './member-home-data';

describe('MemberHomeData', () => {
  let service: MemberHomeData;

  beforeEach(() => {
    service = TestBed.inject(MemberHomeData);
  });

  it('lists the planned bookings of the member, soonest first', () => {
    expect(service.bookings().map((row) => [row.course, row.when, row.room, row.status])).toEqual([
      ['Cross training', 'Lun. 9 nov. · 09:00', 'Salle 1', 'CONFIRMED'],
      ['Musculation', 'Mer. 11 nov. · 17:00', 'Salle principale', 'PENDING'],
    ]);
  });

  it('gives the next session', () => {
    expect(service.nextSession()).toEqual({
      course: 'Cross training',
      details: 'Lun. 9 novembre · 09:00 · Salle 1',
      coach: expect.stringMatching(/^\S+ \S\.$/),
      status: 'CONFIRMED',
    });
  });

  it('has no next session when the bookings are cancelled', () => {
    const bookings = TestBed.inject(BookingMock);
    bookings.forPerson(1).forEach((booking) => bookings.cancel(booking.id));

    expect(service.bookings()).toEqual([]);
    expect(service.nextSession()).toBeUndefined();
  });

  it('gives the active subscription', () => {
    expect(service.subscription()).toEqual({ name: 'Mensuel', endDate: '1 décembre 2026' });
  });
});
