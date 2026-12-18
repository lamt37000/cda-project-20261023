import { BookingListItem } from '../../../models/booking.models';

/**
 * Bookings (réservations) data access. Components inject this class;
 * `provideSqlData()` / `provideApiData()` choose the implementation.
 */
export abstract class BookingService {
  /** Bookings of a member that are not cancelled, earliest session first. */
  abstract getByPersonId(personId: number): Promise<BookingListItem[]>;
  /**
   * Cancels a booking of the member (or takes them off the waiting list).
   * Rejects when the booking does not exist, belongs to someone else or is already cancelled.
   */
  abstract cancel(personId: number, bookingId: number): Promise<void>;
}
