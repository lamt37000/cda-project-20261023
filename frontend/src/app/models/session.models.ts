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
  status: SessionStatus;
};
