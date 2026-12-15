import { Session, SessionInput, SessionListItem } from '../../../models/session.models';

/**
 * Sessions (séances) data access. Components inject this class;
 * `provideSqlData()` / `provideApiData()` choose the implementation.
 * Datetimes are local ISO strings without offset (`2026-11-09T12:30:00`).
 */
export abstract class SessionService {
  abstract getAll(): Promise<SessionListItem[]>;
  abstract getById(id: number): Promise<Session | undefined>;
  /** Updates the given fields only; rejects when the session does not exist. */
  abstract update(id: number, changes: Partial<SessionInput>): Promise<Session>;
}
