import { DatePipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';
import { CalendarEvent, CalTimeGridView, EventChange } from '@ascentsparksoftware/angular-calendar';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { addWeeks, format, isSameDay, startOfDay, startOfWeek } from 'date-fns';
import {
  SESSION_STATUS_LABELS,
  SessionListItem,
  SessionStatus,
} from '../../../models/session.models';
import { SessionService } from '../../../services/data/session/session.service';
import { CALENDAR_ACCENT_COLOR } from '../../../shared/calendar/calendar-theme';

/** The calendar needs hex values, not CSS variables. */
const STATUS_COLORS: Record<SessionStatus, string> = {
  PLANNED: '#3baa3a',
  DONE: '#64748b',
  CANCELLED: '#131f32',
};

/** Marks of the statuses besides their color (RGAA 3.1), styled in shared/calendar/calendar.css. */
const STATUS_CLASSES: Partial<Record<SessionStatus, string>> = {
  DONE: 'app-calendar-event--done',
  CANCELLED: 'app-calendar-event--cancelled',
};

/** Displayed hours of the day, in minutes since midnight. */
const DAY_START_MINUTES = 6 * 60;
const DAY_END_MINUTES = 23 * 60;

function currentWeek(): Date {
  return startOfWeek(new Date(), { weekStartsOn: 1 });
}

/** Same format as the API: local datetime without offset. */
function toLocalIso(date: Date): string {
  return format(date, "yyyy-MM-dd'T'HH:mm:ss");
}

function minutesSinceMidnight(date: Date): number {
  return (date.getTime() - startOfDay(date).getTime()) / 60_000;
}

/** Session datetimes have no offset: `new Date()` and the calendar both use the browser time zone. */
function toEvent(session: SessionListItem): CalendarEvent {
  const status = SESSION_STATUS_LABELS[session.status];
  return {
    id: String(session.id),
    title: `${session.courseTitle} · ${session.room} · ${status}`,
    start: new Date(session.startAt),
    end: new Date(session.endAt),
    status: session.status,
    cssClass: STATUS_CLASSES[session.status],
    // Only upcoming sessions can be rescheduled
    isReadonly: session.status !== 'PLANNED',
  };
}

/**
 * Accepts only a move (no resize, no creation) that stays on the same day,
 * inside the displayed hours, and does not start in the past.
 */
function isAllowedChange(change: EventChange): boolean {
  if (change.kind !== 'move' || !change.event || !change.start || !change.end) {
    return false;
  }
  const start = new Date(change.start.epochMs);
  const end = new Date(change.end.epochMs);
  return (
    isSameDay(start, change.event.start as Date) &&
    isSameDay(start, end) &&
    minutesSinceMidnight(start) >= DAY_START_MINUTES &&
    minutesSinceMidnight(end) <= DAY_END_MINUTES &&
    start.getTime() >= Date.now()
  );
}

@Component({
  imports: [CalTimeGridView, DatePipe, HlmButton, NgIcon],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
  selector: 'app-sessions',
  templateUrl: './sessions.html',
  // Sessions keep their duration: hide the resize handles of the calendar
  styles: ':host ::ng-deep .cal-tg__resize { display: none; }',
})
export class Sessions {
  private readonly sessionService = inject(SessionService);

  private readonly sessions = resource({ loader: () => this.sessionService.getAll() });

  protected readonly loadFailed = computed(() => this.sessions.error() !== undefined);
  protected readonly moveFailed = signal(false);
  protected readonly events = computed(() =>
    this.sessions.hasValue() ? this.sessions.value().map(toEvent) : [],
  );

  protected readonly statusColors = STATUS_COLORS;
  protected readonly accentColor = CALENDAR_ACCENT_COLOR;
  protected readonly dayStartMinutes = DAY_START_MINUTES;
  protected readonly dayEndMinutes = DAY_END_MINUTES;
  protected readonly isAllowedChange = isAllowedChange;
  protected readonly today = new Date();
  /** Monday of the displayed week. */
  protected readonly week = signal(currentWeek());

  protected moveWeek(count: number): void {
    this.week.update((week) => addWeeks(week, count));
  }

  protected showCurrentWeek(): void {
    this.week.set(currentWeek());
  }

  /** Shows the new time at once, then saves it; reloads the sessions if the save fails. */
  protected async moveSession(change: EventChange): Promise<void> {
    if (!change.event || !change.start || !change.end) {
      return;
    }
    const id = Number(change.event.id);
    const startAt = toLocalIso(new Date(change.start.epochMs));
    const endAt = toLocalIso(new Date(change.end.epochMs));

    this.moveFailed.set(false);
    this.sessions.update((sessions) =>
      sessions?.map((session) => (session.id === id ? { ...session, startAt, endAt } : session)),
    );
    try {
      await this.sessionService.update(id, { startDatetime: startAt, endDatetime: endAt });
    } catch {
      this.moveFailed.set(true);
      this.sessions.reload();
    }
  }
}
