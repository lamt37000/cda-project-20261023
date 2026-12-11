import { inject, Service } from '@angular/core';
import { SessionListItem } from '../../../models/session.models';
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

@Service()
export class SessionSqlService extends SessionService {
  private readonly database = inject(SqlDatabase);

  /** Every session, whatever its status, earliest first. */
  async getAll(): Promise<SessionListItem[]> {
    return this.database.query<SessionListItem>(
      `${SELECT_SESSIONS} ORDER BY s.start_datetime, s.id`,
    );
  }
}
