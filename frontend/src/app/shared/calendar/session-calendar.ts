import { CalendarEvent } from '@ascentsparksoftware/angular-calendar';
import { SESSION_STATUS_LABELS, SessionListItem, SessionStatus } from '../../models/session.models';

/** Colors of the sessions on the calendars, as `[statusColors]`: the library needs hex values. */
export const SESSION_STATUS_COLORS: Record<SessionStatus, string> = {
  PLANNED: '#3baa3a',
  DONE: '#64748b',
  CANCELLED: '#131f32',
};

/** Marks of the statuses besides their color (RGAA 3.1), styled in calendar.css. */
export const SESSION_STATUS_CLASSES: Partial<Record<SessionStatus, string>> = {
  DONE: 'app-calendar-event--done',
  CANCELLED: 'app-calendar-event--cancelled',
};

/**
 * A session as a calendar event, titled « course · room · status ».
 * Session datetimes have no offset: `new Date()` and the calendar both use the browser time zone.
 * @param readonly the event ignores clicks and cannot be moved
 */
export function sessionToEvent(session: SessionListItem, readonly: boolean): CalendarEvent {
  const status = SESSION_STATUS_LABELS[session.status];
  return {
    id: String(session.id),
    title: `${session.courseTitle} · ${session.room} · ${status}`,
    start: new Date(session.startAt),
    end: new Date(session.endAt),
    status: session.status,
    cssClass: SESSION_STATUS_CLASSES[session.status],
    isReadonly: readonly,
  };
}
