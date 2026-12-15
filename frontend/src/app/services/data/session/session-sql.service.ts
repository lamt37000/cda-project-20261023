import { inject, Service } from '@angular/core';
import {
  Session,
  SessionInput,
  SessionListItem,
  sessionStatus,
} from '../../../models/session.models';
import { SqlDatabase } from '../sql/sql-database';
import { SessionService } from './session.service';

/** Local ISO datetime without offset, as the services return it. */
const isoDateTime = (column: string): string => `strftime('%Y-%m-%dT%H:%M:%S', ${column})`;

/** Dates are ISO strings and `duration` is in minutes: the templates format them. */
const SELECT_SESSIONS = `
  SELECT s.id AS id,
         strftime('%Y-%m-%d', s.start_datetime) AS date,
         ${isoDateTime('s.start_datetime')} AS startAt,
         ${isoDateTime('s.end_datetime')} AS endAt,
         c.name AS courseTitle,
         r.label AS room,
         CAST((strftime('%s', s.end_datetime) - strftime('%s', s.start_datetime)) / 60 AS TEXT)
           AS duration,
         ${isoDateTime('s.cancelled_at')} AS cancelledAt
  FROM sessions s
  JOIN courses c ON c.id = s.course_id
  JOIN rooms r ON r.id = s.room_id`;

const SELECT_SESSION = `
  SELECT id, course_id AS courseId, room_id AS roomId, professor_id AS professorId,
         ${isoDateTime('start_datetime')} AS startDatetime,
         ${isoDateTime('end_datetime')} AS endDatetime,
         capacity,
         ${isoDateTime('cancelled_at')} AS cancelledAt
  FROM sessions`;

type SessionListRow = Omit<SessionListItem, 'status'> & { cancelledAt: string | null };

@Service()
export class SessionSqlService extends SessionService {
  private readonly database = inject(SqlDatabase);

  /** Every session, whatever its status, earliest first. */
  async getAll(): Promise<SessionListItem[]> {
    const rows = await this.database.query<SessionListRow>(
      `${SELECT_SESSIONS} ORDER BY s.start_datetime, s.id`,
    );
    const now = new Date();
    return rows.map(({ cancelledAt, ...session }) => ({
      ...session,
      status: sessionStatus(cancelledAt, session.endAt, now),
    }));
  }

  async getById(id: number): Promise<Session | undefined> {
    const [row] = await this.database.query<Omit<Session, 'status'>>(
      `${SELECT_SESSION} WHERE id = ?`,
      [id],
    );
    return row && { ...row, status: sessionStatus(row.cancelledAt, row.endDatetime) };
  }

  /**
   * `datetime()` stores the ISO values in the dump format (`YYYY-MM-DD HH:MM:SS`).
   * `cancelledAt: null` restores a cancelled session; leaving it out keeps it as is.
   */
  async update(id: number, changes: Partial<SessionInput>): Promise<Session> {
    await this.database.run(
      `UPDATE sessions
       SET course_id = COALESCE(?, course_id),
           room_id = COALESCE(?, room_id),
           professor_id = COALESCE(?, professor_id),
           start_datetime = COALESCE(datetime(?), start_datetime),
           end_datetime = COALESCE(datetime(?), end_datetime),
           capacity = COALESCE(?, capacity),
           cancelled_at = CASE WHEN ? THEN datetime(?) ELSE cancelled_at END
       WHERE id = ?`,
      [
        changes.courseId ?? null,
        changes.roomId ?? null,
        changes.professorId ?? null,
        changes.startDatetime ?? null,
        changes.endDatetime ?? null,
        changes.capacity ?? null,
        changes.cancelledAt === undefined ? 0 : 1,
        changes.cancelledAt ?? null,
        id,
      ],
    );
    return this.getExisting(id);
  }

  private async getExisting(id: number): Promise<Session> {
    const session = await this.getById(id);
    if (!session) {
      throw new Error(`Session ${id} not found`);
    }
    return session;
  }
}
