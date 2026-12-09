import { TestBed } from '@angular/core/testing';
import { BookingMock } from '../../../services/mock/booking-mock';
import { MemberDashboardData } from './member-dashboard-data';

describe('MemberDashboardData', () => {
  let service: MemberDashboardData;

  beforeEach(() => {
    service = TestBed.inject(MemberDashboardData);
  });

  it('lists the planned bookings of the member, soonest first', () => {
    expect(service.bookings().map((row) => [row.course, row.start, row.room, row.status])).toEqual([
      ['Cross training', '2026-11-09T09:00:00', 'Salle 1', 'CONFIRMED'],
      ['Musculation', '2026-11-11T17:00:00', 'Salle principale', 'PENDING'],
    ]);
  });

  it('gives the next session', () => {
    expect(service.nextSession()).toEqual({
      course: 'Cross training',
      start: '2026-11-09T09:00:00',
      room: 'Salle 1',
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
    expect(service.subscription()).toEqual({ name: 'Mensuel', endDate: '2026-12-01' });
  });
});
