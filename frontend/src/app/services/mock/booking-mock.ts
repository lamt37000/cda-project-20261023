import { Service } from '@angular/core';
import { Booking } from '../../models/booking.models';
import { MockCrud } from './mock-crud';

const BOOKINGS: Booking[] = [
  {
    id: 1,
    personId: 1,
    sessionId: 1,
    status: 'CONFIRMED',
    createdAt: '2026-11-02T10:00:00',
    cancellationDate: null,
  },
  {
    id: 2,
    personId: 1,
    sessionId: 4,
    status: 'PENDING',
    createdAt: '2026-11-03T18:30:00',
    cancellationDate: null,
  },
  {
    id: 3,
    personId: 4,
    sessionId: 1,
    status: 'CONFIRMED',
    createdAt: '2026-11-03T09:15:00',
    cancellationDate: null,
  },
  {
    id: 4,
    personId: 4,
    sessionId: 3,
    status: 'CONFIRMED',
    createdAt: '2026-11-04T12:00:00',
    cancellationDate: null,
  },
  {
    id: 5,
    personId: 5,
    sessionId: 3,
    status: 'CONFIRMED',
    createdAt: '2026-11-04T12:10:00',
    cancellationDate: null,
  },
  {
    id: 6,
    personId: 8,
    sessionId: 3,
    status: 'CONFIRMED',
    createdAt: '2026-11-04T12:20:00',
    cancellationDate: null,
  },
  {
    id: 7,
    personId: 9,
    sessionId: 3,
    status: 'WAITING_LIST',
    createdAt: '2026-11-05T08:00:00',
    cancellationDate: null,
  },
  {
    id: 8,
    personId: 1,
    sessionId: 5,
    status: 'CONFIRMED',
    createdAt: '2026-10-25T10:00:00',
    cancellationDate: null,
  },
  {
    id: 9,
    personId: 5,
    sessionId: 2,
    status: 'CANCELLED',
    createdAt: '2026-11-02T14:00:00',
    cancellationDate: '2026-11-06T09:00:00',
  },
];

@Service()
export class BookingMock extends MockCrud<Booking> {
  constructor() {
    super(BOOKINGS);
  }

  forPerson(personId: number): Booking[] {
    return this.items().filter((booking) => booking.personId === personId);
  }

  forSession(sessionId: number): Booking[] {
    return this.items().filter((booking) => booking.sessionId === sessionId);
  }

  book(personId: number, sessionId: number): Booking {
    return this.add({
      personId,
      sessionId,
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
      cancellationDate: null,
    });
  }

  cancel(id: number): void {
    const booking = this.getById(id);
    if (booking) {
      this.update({ ...booking, status: 'CANCELLED', cancellationDate: new Date().toISOString() });
    }
  }
}
