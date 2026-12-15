import { inject, Service } from '@angular/core';
import { Session, SessionInput, SessionListItem } from '../../../models/session.models';
import { SqlDatabase } from '../sql/sql-database';
import { SessionService } from './session.service';

/** Dates are ISO strings and `duration` is in minutes: the templates format them. */
const SELECT_SESSIONS = `
  SELECT s.id AS id,
         strftime('%Y-%m-%d', s.start_datetime) AS date,
         strftime('%Y-%m-%dT%H:%M:%S', s.start_datetime) AS startAt,
         strftime('%Y-%m-%dT%H:%M:%S', s.end_datetime) AS endAt,
         c.name AS courseTitle,
         r.label AS room,
         CAST((strftime('%s', s.end_datetime) - strftime('%s', s.start_datetime)) / 60 AS TEXT)
           AS duration,
         s.status AS status
  FROM sessions s
  JOIN courses c ON c.id = s.course_id
  JOIN rooms r ON r.id = s.room_id`;

/** One session as stored, with ISO datetimes like `getAll`. */
const SELECT_SESSION = `
  SELECT id, course_id AS courseId, room_id AS roomId, professor_id AS professorId,
         strftime('%Y-%m-%dT%H:%M:%S', start_datetime) AS startDatetime,
         strftime('%Y-%m-%dT%H:%M:%S', end_datetime) AS endDatetime,
         capacity, status
  FROM sessions`;

@Service()
export class SessionSqlService extends SessionService {
  private readonly database = inject(SqlDatabase);

  /** Every session, whatever its status, earliest first. */
  async getAll(): Promise<SessionListItem[]> {
    return this.database.query<SessionListItem>(
      `${SELECT_SESSIONS} ORDER BY s.start_datetime, s.id`,
    );
  }

  async getById(id: number): Promise<Session | undefined> {
    const [session] = await this.database.query<Session>(`${SELECT_SESSION} WHERE id = ?`, [id]);
    return session;
  }

  /** `datetime()` stores the ISO values in the dump format (`YYYY-MM-DD HH:MM:SS`). */
  async update(id: number, changes: Partial<SessionInput>): Promise<Session> {
    await this.database.run(
      `UPDATE sessions
       SET course_id = COALESCE(?, course_id),
           room_id = COALESCE(?, room_id),
           professor_id = COALESCE(?, professor_id),
           start_datetime = COALESCE(datetime(?), start_datetime),
           end_datetime = COALESCE(datetime(?), end_datetime),
           capacity = COALESCE(?, capacity),
           status = COALESCE(?, status)
       WHERE id = ?`,
      [
        changes.courseId ?? null,
        changes.roomId ?? null,
        changes.professorId ?? null,
        changes.startDatetime ?? null,
        changes.endDatetime ?? null,
        changes.capacity ?? null,
        changes.status ?? null,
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
