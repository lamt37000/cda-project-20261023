import { inject, Service } from '@angular/core';
import { BookingListItem } from '../../../models/booking.models';
import { SqlDatabase } from '../sql/sql-database';
import { BookingService } from './booking.service';

/**
 * The status code of the database is `WAITING`, the app uses `WAITING_LIST`.
 * The waiting rank counts the waiting bookings of the same session made before this one.
 */
const SELECT_BOOKINGS = `
  SELECT b.id AS id,
         b.session_id AS sessionId,
         strftime('%Y-%m-%dT%H:%M:%S', s.start_datetime) AS start,
         c.name AS courseTitle,
         r.label AS room,
         p.first_name || ' ' || substr(p.last_name, 1, 1) || '.' AS coach,
         CASE st.code WHEN 'WAITING' THEN 'WAITING_LIST' ELSE st.code END AS status,
         CASE st.code WHEN 'WAITING' THEN (
           SELECT COUNT(*)
           FROM bookings other
           WHERE other.session_id = b.session_id
             AND other.status_id = b.status_id
             AND (other.created_at < b.created_at
                  OR (other.created_at = b.created_at AND other.id <= b.id))
         ) END AS waitingRank
  FROM bookings b
  JOIN statuses st ON st.id = b.status_id
  JOIN sessions s ON s.id = b.session_id
  JOIN courses c ON c.id = s.course_id
  JOIN rooms r ON r.id = s.room_id
  JOIN persons p ON p.id = s.professor_id`;

@Service()
export class BookingSqlService extends BookingService {
  private readonly database = inject(SqlDatabase);

  getByPersonId(personId: number): Promise<BookingListItem[]> {
    return this.database.query<BookingListItem>(
      `${SELECT_BOOKINGS}
       WHERE b.person_id = ? AND st.code <> 'CANCELLED'
       ORDER BY s.start_datetime, b.id`,
      [personId],
    );
  }

  async cancel(personId: number, bookingId: number): Promise<void> {
    const changed = await this.database.run(
      `UPDATE bookings
       SET status_id = (SELECT id FROM statuses WHERE domain = 'BOOKING' AND code = 'CANCELLED'),
           cancellation_date = datetime('now', 'localtime')
       WHERE id = ? AND person_id = ?
         AND status_id <> (SELECT id FROM statuses WHERE domain = 'BOOKING' AND code = 'CANCELLED')`,
      [bookingId, personId],
    );
    if (changed === 0) {
      throw new Error(`Booking ${bookingId} cannot be cancelled.`);
    }
  }
}
