import { BookingStatus } from '../../../models/booking.models';

/**
 * Display data of the member dashboard.
 * Cards only read these types: when the data model changes, only MemberDashboardData has to change.
 * Dates are ISO strings: the templates format them with the `date` pipe.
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
  /** ISO date-time */
  start: string;
  room: string;
  coach: string;
  status: BookingStatus;
};

export type SubscriptionSummary = {
  name: string;
  /** ISO date */
  endDate: string;
};

export type BookingRow = {
  id: number;
  course: string;
  /** ISO date-time */
  start: string;
  room: string;
  status: BookingStatus;
};

export type ActivityRow = {
  id: number;
  title: string;
  /** ISO date */
  date: string;
  durationMinutes: number;
};
