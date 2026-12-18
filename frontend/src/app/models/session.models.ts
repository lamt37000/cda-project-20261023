/** Never stored: computed by `sessionStatus()` from `cancelledAt` and the end of the session. */
export type SessionStatus = 'PLANNED' | 'DONE' | 'CANCELLED';

export type Session = {
  id: number;
  courseId: number;
  roomId: number;
  professorId: number;
  startDatetime: string;
  endDatetime: string;
  capacity: number;
  /** When the session was cancelled; `null` while it is not. */
  cancelledAt: string | null;
  /** Read-only: see `sessionStatus()`. */
  status: SessionStatus;
};

/** Fields of a session that can be created or updated (`status` is computed). */
export type SessionInput = Omit<Session, 'id' | 'status'>;

export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  PLANNED: 'Planifiée',
  DONE: 'Terminée',
  CANCELLED: 'Annulée',
};

/**
 * Status of a session: cancelled when `cancelledAt` is set, done once its end has passed,
 * planned otherwise. Datetimes are local ISO strings without offset, like `now`.
 */
export function sessionStatus(
  cancelledAt: string | null,
  endDatetime: string,
  now = new Date(),
): SessionStatus {
  if (cancelledAt !== null) {
    return 'CANCELLED';
  }
  return new Date(endDatetime) <= now ? 'DONE' : 'PLANNED';
}

export type SessionListItem = {
  id: number;
  startAt: string;
  endAt: string;
  courseTitle: string;
  room: string;
  /** PERSONS id of the coach who teaches the session. */
  professorId: number;
  status: SessionStatus;
};

/** Opening hours of the club, in minutes since midnight: sessions take place inside them. */
export const OPENING_MINUTES = 9 * 60;
export const CLOSING_MINUTES = 19 * 60;

export type SessionCourseOption = {
  id: number;
  name: string;
  durationMinutes: number;
  maxCapacity: number;
};

export type SessionRoomOption = {
  id: number;
  label: string;
  capacity: number;
};

export type SessionCoachOption = {
  id: number;
  name: string;
};

/** The course, room and coach of a session, as chosen in the session form. */
export type SessionChoices = Pick<SessionInput, 'courseId' | 'roomId' | 'professorId'>;

/** Choices of the session form: active courses, rooms and coaches, sorted by name. */
export type SessionFormOptions = {
  courses: SessionCourseOption[];
  rooms: SessionRoomOption[];
  coaches: SessionCoachOption[];
};
