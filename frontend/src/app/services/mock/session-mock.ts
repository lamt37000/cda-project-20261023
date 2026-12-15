import { inject, Service } from '@angular/core';
import { Session } from '../../models/session.models';
import { BookingMock } from './booking-mock';
import { MockCrud } from './mock-crud';

const SESSIONS: Session[] = [
  {
    id: 1,
    courseId: 1,
    roomId: 1,
    professorId: 6,
    startDatetime: '2026-11-09T09:00:00',
    endDatetime: '2026-11-09T10:00:00',
    capacity: 12,
    cancelledAt: null,
    status: 'PLANNED',
  },
  {
    id: 2,
    courseId: 4,
    roomId: 2,
    professorId: 2,
    startDatetime: '2026-11-09T12:30:00',
    endDatetime: '2026-11-09T13:30:00',
    capacity: 12,
    cancelledAt: null,
    status: 'PLANNED',
  },
  {
    id: 3,
    courseId: 3,
    roomId: 3,
    professorId: 7,
    startDatetime: '2026-11-09T18:00:00',
    endDatetime: '2026-11-09T19:00:00',
    capacity: 3,
    cancelledAt: null,
    status: 'PLANNED',
  },
  {
    id: 4,
    courseId: 3,
    roomId: 3,
    professorId: 7,
    startDatetime: '2026-11-11T17:00:00',
    endDatetime: '2026-11-11T18:00:00',
    capacity: 15,
    cancelledAt: null,
    status: 'PLANNED',
  },
  {
    id: 5,
    courseId: 1,
    roomId: 1,
    professorId: 6,
    startDatetime: '2026-10-30T09:00:00',
    endDatetime: '2026-10-30T10:00:00',
    capacity: 12,
    cancelledAt: null,
    status: 'DONE',
  },
  {
    id: 6,
    courseId: 4,
    roomId: 2,
    professorId: 2,
    startDatetime: '2026-10-30T17:00:00',
    endDatetime: '2026-10-30T18:00:00',
    capacity: 15,
    cancelledAt: null,
    status: 'DONE',
  },
];

@Service()
export class SessionMock extends MockCrud<Session> {
  private readonly bookings = inject(BookingMock);

  constructor() {
    super(SESSIONS);
  }

  remainingPlaces(sessionId: number): number {
    const session = this.getById(sessionId);
    if (!session) {
      return 0;
    }
    const taken = this.bookings
      .forSession(sessionId)
      .filter((booking) => booking.status === 'CONFIRMED' || booking.status === 'PENDING').length;
    return Math.max(0, session.capacity - taken);
  }
}
