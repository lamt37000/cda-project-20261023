import { BookingStatus } from '../../../models/booking.models';

/**
 * Display data of the member home page.
 * Cards only read these types: when the data model changes, only MemberHomeData has to change.
 */

export type GoalSummary = {
  title: string;
  achieved: number;
  target: number;
  unit: string;
  message: string;
};

export type NextSession = {
  course: string;
  /** `Lun. 9 novembre · 09:00 · Salle 1` */
  details: string;
  coach: string;
  status: BookingStatus;
};

export type SubscriptionSummary = {
  name: string;
  /** `1 décembre 2026` */
  endDate: string;
};

export type BookingRow = {
  id: number;
  course: string;
  /** `Lun. 9 nov. · 09:00` */
  when: string;
  room: string;
  status: BookingStatus;
};

export type ActivityRow = {
  id: number;
  title: string;
  /** `Lun. 2 nov. · 60 min` */
  details: string;
};
