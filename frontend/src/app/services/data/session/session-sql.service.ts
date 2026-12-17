import { inject, Service } from '@angular/core';
import {
  Session,
  SessionCoachOption,
  SessionChoices,
  SessionCourseOption,
  SessionFormOptions,
  SessionInput,
  SessionListItem,
  SessionRoomOption,
  sessionStatus,
} from '../../../models/session.models';
import { SqlValue } from 'sql.js';
import { SqlDatabase } from '../sql/sql-database';
import { SessionConflictError, SessionService } from './session.service';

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

/** Fields that change when or where a session takes place, and who teaches it. */
const SCHEDULE_FIELDS = [
  'roomId',
  'professorId',
  'startDatetime',
  'endDatetime',
  'cancelledAt',
] as const satisfies (keyof SessionInput)[];

type SessionListRow = Omit<SessionListItem, 'status'> & { cancelledAt: string | null };

@Service()
export class SessionSqlService extends SessionService {
  private readonly database = inject(SqlDatabase);

  /** Every session, whatever its status, earliest first. */
  getAll(): Promise<SessionListItem[]> {
    return this.list(`${SELECT_SESSIONS} ORDER BY s.start_datetime, s.id`);
  }

  /** Sessions of one coach (`professorId` is a PERSONS id), whatever their status, earliest first. */
  getByProfessor(professorId: number): Promise<SessionListItem[]> {
    return this.list(
      `${SELECT_SESSIONS} WHERE s.professor_id = ? ORDER BY s.start_datetime, s.id`,
      [professorId],
    );
  }

  private async list(sql: string, params: SqlValue[] = []): Promise<SessionListItem[]> {
    const rows = await this.database.query<SessionListRow>(sql, params);
    const now = new Date();
    return rows.map(({ cancelledAt, ...session }) => ({
      ...session,
      status: sessionStatus(cancelledAt, session.endAt, now),
    }));
  }

  /**
   * Active courses and rooms, and active coaches (role COACH), sorted by name. The course,
   * room and coach of `current` (the edited session) are included even when inactive.
   */
  async getFormOptions(current?: SessionChoices): Promise<SessionFormOptions> {
    const courses = await this.database.query<SessionCourseOption>(
      `SELECT id, name, duration_minutes AS durationMinutes, max_capacity AS maxCapacity
         FROM courses WHERE is_active = 1 OR id = ? ORDER BY name`,
      [current?.courseId ?? null],
    );
    const rooms = await this.database.query<SessionRoomOption>(
      'SELECT id, label, capacity FROM rooms WHERE is_active = 1 OR id = ? ORDER BY label',
      [current?.roomId ?? null],
    );
    const coaches = await this.database.query<SessionCoachOption>(
      `SELECT p.id AS id, p.first_name || ' ' || p.last_name AS name
         FROM persons p
         WHERE p.id = ?
            OR (p.is_active = 1 AND EXISTS (
                 SELECT 1 FROM users u
                   JOIN user_security_roles ur ON ur.user_id = u.id
                   JOIN security_roles r ON r.id = ur.security_role_id
                  WHERE u.person_id = p.id AND u.is_active = 1 AND r.code = 'COACH'))
         ORDER BY p.first_name, p.last_name`,
      [current?.professorId ?? null],
    );
    return { courses, rooms, coaches };
  }

  async getById(id: number): Promise<Session | undefined> {
    const [row] = await this.database.query<Omit<Session, 'status'>>(
      `${SELECT_SESSION} WHERE id = ?`,
      [id],
    );
    return row && { ...row, status: sessionStatus(row.cancelledAt, row.endDatetime) };
  }

  /** `datetime()` stores the ISO values in the dump format (`YYYY-MM-DD HH:MM:SS`). */
  create(data: SessionInput): Promise<Session> {
    return this.database.transaction(async () => {
      await this.assertAvailable(data);
      await this.database.run(
        `INSERT INTO sessions (course_id, room_id, professor_id, start_datetime, end_datetime,
                               capacity, cancelled_at, created_at)
         VALUES (?, ?, ?, datetime(?), datetime(?), ?, datetime(?), datetime('now'))`,
        [
          data.courseId,
          data.roomId,
          data.professorId,
          data.startDatetime,
          data.endDatetime,
          data.capacity,
          data.cancelledAt,
        ],
      );
      const [{ id }] = await this.database.query<{ id: number }>(
        'SELECT last_insert_rowid() AS id',
      );
      return this.getExisting(id);
    });
  }

  /**
   * `datetime()` stores the ISO values in the dump format (`YYYY-MM-DD HH:MM:SS`).
   * `cancelledAt: null` restores a cancelled session; leaving it out keeps it as is.
   * A change of time, room or coach (or a restored session) is checked like `create`.
   */
  update(id: number, changes: Partial<SessionInput>): Promise<Session> {
    return this.database.transaction(async () => {
      const current = await this.getExisting(id);
      const updated: SessionInput = { ...current, ...changes };
      const reschedules = SCHEDULE_FIELDS.some((field) => changes[field] !== undefined);
      if (reschedules && updated.cancelledAt === null) {
        await this.assertAvailable(updated, id);
      }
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
    });
  }

  /**
   * Rejects when another session, not cancelled, uses the room or the coach at that time.
   * `ignoredId` is the session being updated, which does not conflict with itself.
   */
  private async assertAvailable(data: SessionInput, ignoredId = -1): Promise<void> {
    const [busy] = await this.database.query<{ roomId: number; professorId: number }>(
      `SELECT room_id AS roomId, professor_id AS professorId
       FROM sessions
       WHERE cancelled_at IS NULL
         AND id <> ?
         AND (room_id = ? OR professor_id = ?)
         AND start_datetime < datetime(?) AND end_datetime > datetime(?)
       ORDER BY room_id = ? DESC
       LIMIT 1`,
      [ignoredId, data.roomId, data.professorId, data.endDatetime, data.startDatetime, data.roomId],
    );
    if (busy) {
      throw new SessionConflictError(busy.roomId === data.roomId ? 'room' : 'coach');
    }
  }

  private async getExisting(id: number): Promise<Session> {
    const session = await this.getById(id);
    if (!session) {
      throw new Error(`Session ${id} not found`);
    }
    return session;
  }
}
