export type SessionStatus = 'PLANNED' | 'DONE' | 'CANCELLED';

export type Session = {
  id: number;
  courseId: number;
  roomId: number;
  professorId: number;
  startDatetime: string;
  endDatetime: string;
  capacity: number;
  status: SessionStatus;
};

export const SESSION_STATUS_LABELS: Record<SessionStatus, string> = {
  PLANNED: 'Planifiée',
  DONE: 'Terminée',
  CANCELLED: 'Annulée',
};

export type SessionListItem = {
  id: number;
  date: string;
  startAt: string;
  endAt: string;
  courseTitle: string;
  room: string;
  duration: string;
  status: string;
};
