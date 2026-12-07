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
