import { InjectionToken } from '@angular/core';
import { Activity } from '../../../models/activity.models';
import { Goal, GOAL_TYPE_UNITS } from '../../../models/goal.models';

/** Current date, injectable so tests can freeze it. */
export const TODAY = new InjectionToken<Date>('TODAY', { factory: () => new Date() });

const DAYS = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
const MONTHS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];
const SHORT_MONTHS = [
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.',
];

/** Parses `YYYY-MM-DD` as a local date (not UTC) and full ISO strings as usual. */
export function parseDate(value: string): Date {
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);
}

/** `Lun. 9 nov.` or, with `long`, `Lun. 9 novembre`. */
export function formatDay(value: string, long = false): string {
  const date = parseDate(value);
  const months = long ? MONTHS : SHORT_MONTHS;
  return `${DAYS[date.getDay()]} ${date.getDate()} ${months[date.getMonth()]}`;
}

/** `1 décembre 2026`. */
export function formatFullDate(value: string): string {
  const date = parseDate(value);
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** `09:00`. */
export function formatTime(value: string): string {
  const date = parseDate(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export type GoalProgress = {
  title: string;
  /** Result computed from the recorded activities; null when the goal type has no measure. */
  achieved: number | null;
  target: number;
  unit: string;
  /** 0 to 100. */
  percent: number;
  message: string;
};

function startOfWeek(today: Date): Date {
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
}

function formatNumber(value: number): string {
  return String(Math.round(value * 10) / 10).replace('.', ',');
}

/**
 * Compares the goal value with the recorded activities.
 * The result is never persisted: it is recomputed on every display.
 */
export function computeGoalProgress(
  goal: Goal,
  activities: readonly Activity[],
  today: Date,
): GoalProgress {
  const unit = GOAL_TYPE_UNITS[goal.type];
  const target = goal.value;

  if (goal.type === 'FREE') {
    return { title: 'Mon objectif', achieved: null, target, unit, percent: 0, message: '' };
  }

  let title: string;
  let achieved: number;
  if (goal.type === 'REGULARITY') {
    const from = startOfWeek(today);
    const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 7);
    title = 'Objectif de la semaine';
    achieved = activities.filter((activity) => {
      const date = parseDate(activity.date);
      return date >= from && date < to;
    }).length;
  } else {
    title = 'Objectif du mois';
    const minutes = activities
      .filter((activity) => {
        const date = parseDate(activity.date);
        return date.getFullYear() === today.getFullYear() && date.getMonth() === today.getMonth();
      })
      .reduce((total, activity) => total + activity.durationMinutes, 0);
    achieved = Math.round((minutes / 60) * 10) / 10;
  }

  const remaining = target - achieved;
  let message: string;
  if (remaining <= 0) {
    message = 'Objectif atteint, bravo !';
  } else if (goal.type === 'REGULARITY') {
    message =
      remaining === 1
        ? "Plus qu'une séance pour l'atteindre"
        : `Plus que ${remaining} séances pour l'atteindre`;
  } else {
    message = `Plus que ${formatNumber(remaining)} h pour l'atteindre`;
  }

  const percent = target > 0 ? Math.min(100, Math.round((achieved / target) * 100)) : 0;
  return { title, achieved, target, unit, percent, message };
}
