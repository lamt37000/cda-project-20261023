import { EventChange } from '@ascentsparksoftware/angular-calendar';
import { addDays, addHours, addMinutes, isSameDay, startOfDay, startOfHour } from 'date-fns';
import { MANAGEMENT_ROLES } from '../../guards/role.guard';
import { SignedInUser } from '../../models/auth.models';
import { CLOSING_MINUTES, OPENING_MINUTES, SessionListItem } from '../../models/session.models';

function minutesSinceMidnight(date: Date): number {
  return (date.getTime() - startOfDay(date).getTime()) / 60_000;
}

/**
 * Done sessions cannot change, nor cancelled ones once their end has passed (like a done
 * session): they can no longer be restored or edited.
 */
export function isLocked(session: SessionListItem, now: Date): boolean {
  return (
    session.status === 'DONE' ||
    (session.status === 'CANCELLED' && new Date(session.endAt).getTime() <= now.getTime())
  );
}

/**
 * Whether `user` may edit, cancel or restore `session`: managers every session, coaches only
 * the sessions they teach. A locked session (`isLocked`) cannot be changed by anyone.
 */
export function canEdit(
  session: SessionListItem,
  user: SignedInUser | null | undefined,
  now: Date,
): boolean {
  if (!user || isLocked(session, now)) {
    return false;
  }
  if (user.roles.some((role) => MANAGEMENT_ROLES.includes(role))) {
    return true;
  }
  return user.roles.includes('COACH') && session.professorId === user.personId;
}

/** Inside the opening hours of a single day, and not in the past. */
export function isPlannable(start: Date, end: Date, now = new Date()): boolean {
  return (
    isSameDay(start, end) &&
    minutesSinceMidnight(start) >= OPENING_MINUTES &&
    minutesSinceMidnight(end) <= CLOSING_MINUTES &&
    start.getTime() >= now.getTime()
  );
}

/**
 * Accepts a move of a planned session that stays on the same day, or the selection of a new
 * time range, both plannable. Resizing is refused: sessions keep their duration.
 */
export function isAllowedChange(change: EventChange): boolean {
  if (!change.start || !change.end) {
    return false;
  }
  const start = new Date(change.start.epochMs);
  const end = new Date(change.end.epochMs);
  switch (change.kind) {
    case 'move':
      return (
        change.event?.status === 'PLANNED' &&
        isSameDay(start, change.event.start as Date) &&
        isPlannable(start, end)
      );
    case 'create':
      return isPlannable(start, end);
    default:
      return false;
  }
}

/** Start proposed by the « Nouvelle séance » button: the next full hour while the club is open. */
export function nextPlannableHour(now: Date): Date {
  const next = startOfHour(addHours(now, 1));
  const minutes = minutesSinceMidnight(next);
  if (minutes < OPENING_MINUTES) {
    return addMinutes(startOfDay(next), OPENING_MINUTES);
  }
  return minutes + 60 > CLOSING_MINUTES
    ? addMinutes(startOfDay(addDays(next, 1)), OPENING_MINUTES)
    : next;
}
