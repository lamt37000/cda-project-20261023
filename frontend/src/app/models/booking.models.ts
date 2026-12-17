export type BookingStatus = 'CONFIRMED' | 'PENDING' | 'WAITING_LIST' | 'CANCELLED';

export type Booking = {
  id: number;
  personId: number;
  sessionId: number;
  status: BookingStatus;
  createdAt: string;
  cancellationDate: string | null;
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  CONFIRMED: 'Confirmée',
  PENDING: 'En attente',
  WAITING_LIST: "Liste d'attente",
  CANCELLED: 'Annulée',
};

/** One booking of a member, with the session details shown in "Mes réservations". */
export type BookingListItem = {
  id: number;
  sessionId: number;
  /** Local ISO datetime without offset, e.g. `2026-12-11T12:30:00`. */
  start: string;
  courseTitle: string;
  room: string;
  /** First name and initial of the last name, e.g. `Camille R.`. */
  coach: string;
  status: BookingStatus;
  /** Place in the waiting list (1 = next one); `null` when the booking is not waiting. */
  waitingRank: number | null;
};
