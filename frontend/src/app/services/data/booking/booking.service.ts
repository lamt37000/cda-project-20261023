import { BookingListItem } from '../../../models/booking.models';

/**
 * Bookings (réservations) data access. Components inject this class;
 * `provideSqlData()` / `provideApiData()` choose the implementation.
 */
export abstract class BookingService {
  /** Bookings of a member that are not cancelled, earliest session first. */
  abstract getByPersonId(personId: number): Promise<BookingListItem[]>;
}
