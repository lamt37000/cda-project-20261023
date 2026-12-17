import {
  Session,
  SessionChoices,
  SessionFormOptions,
  SessionInput,
  SessionListItem,
} from '../../../models/session.models';

/** Thrown by `create` / `update` when the room or the coach is taken at that time. */
export class SessionConflictError extends Error {
  constructor(readonly resource: 'room' | 'coach') {
    super(`The ${resource} already has a session at that time`);
    this.name = 'SessionConflictError';
  }
}

/**
 * Sessions (séances) data access. Components inject this class;
 * `provideSqlData()` / `provideApiData()` choose the implementation.
 * Datetimes are local ISO strings without offset (`2026-11-09T12:30:00`).
 */
export abstract class SessionService {
  abstract getAll(): Promise<SessionListItem[]>;
  /** Sessions taught by the coach (`professorId` is a PERSONS id), whatever their status. */
  abstract getByProfessor(professorId: number): Promise<SessionListItem[]>;
  abstract getById(id: number): Promise<Session | undefined>;
  /** Choices of the session form; those of `current` (the edited session) even when inactive. */
  abstract getFormOptions(current?: SessionChoices): Promise<SessionFormOptions>;
  /**
   * Rejects with `SessionConflictError` when the room or the coach has another session
   * (not cancelled) overlapping the new one.
   */
  abstract create(data: SessionInput): Promise<Session>;
  /**
   * Updates the given fields only; rejects when the session does not exist, and with
   * `SessionConflictError` like `create` when its new time, room or coach is taken.
   */
  abstract update(id: number, changes: Partial<SessionInput>): Promise<Session>;
}
