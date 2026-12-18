import { DatePipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';
import {
  CalendarEvent,
  CalMonthView,
  CalTimeGridView,
} from '@ascentsparksoftware/angular-calendar';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import {
  addMonths,
  addWeeks,
  endOfMonth,
  endOfWeek,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import {
  SESSION_STATUS_LABELS,
  SessionListItem,
  SessionStatus,
} from '../../../models/session.models';
import { Auth } from '../../../services/auth/auth';
import { SessionService } from '../../../services/data/session/session.service';
import { CALENDAR_ACCENT_COLOR } from '../../../shared/calendar/calendar-theme';
import { SESSION_STATUS_COLORS, sessionToEvent } from '../../../shared/calendar/session-calendar';

/** Display mode of the calendar (Figma: « Semaine » / « Mois » segment). */
export type CoachCalendarView = 'week' | 'month';

const WEEK = { weekStartsOn: 1 } as const;

/** Marker of the sessions of the signed-in coach (ribbon), styled in shared/calendar/calendar.css. */
export const OWN_SESSION_CLASS = 'app-calendar-event--own';
/** Text marker of those sessions (RGAA 3.1): shown first, so it stays visible when cut. */
export const OWN_SESSION_PREFIX = 'Mon cours';

/** The coach only consults the sessions: all are read-only. */
function toEvent(session: SessionListItem, personId: number | undefined): CalendarEvent {
  const event = sessionToEvent(session, true);
  if (session.professorId !== personId) {
    return event;
  }
  return {
    ...event,
    title: `${OWN_SESSION_PREFIX} · ${event.title}`,
    cssClass: [OWN_SESSION_CLASS, event.cssClass].filter(Boolean).join(' '),
  };
}

/**
 * Coach home page (US #47 « Consulter la liste des cours »): every session of the club, by week
 * or by month, read-only, with the sessions of the signed-in coach marked.
 */
@Component({
  imports: [CalMonthView, CalTimeGridView, DatePipe, HlmButton, NgIcon],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
  selector: 'app-coach-dashboard',
  templateUrl: './dashboard.html',
})
export class CoachDashboard {
  private readonly auth = inject(Auth);
  private readonly sessionService = inject(SessionService);

  private readonly sessions = resource({ loader: () => this.sessionService.getAll() });

  protected readonly loadFailed = computed(() => this.sessions.error() !== undefined);
  /** Every session of the club, read-only; those of the signed-in coach are marked. */
  protected readonly events = computed(() => {
    if (!this.sessions.hasValue()) {
      return [];
    }
    const personId = this.auth.user()?.personId;
    return this.sessions.value().map((session) => toEvent(session, personId));
  });

  protected readonly statusColors = SESSION_STATUS_COLORS;
  protected readonly accentColor = CALENDAR_ACCENT_COLOR;
  protected readonly legend = (Object.keys(SESSION_STATUS_COLORS) as SessionStatus[]).map(
    (status) => ({ label: SESSION_STATUS_LABELS[status], color: SESSION_STATUS_COLORS[status] }),
  );
  protected readonly ownSessionPrefix = OWN_SESSION_PREFIX;
  protected readonly today = new Date();

  protected readonly viewOptions: readonly { value: CoachCalendarView; label: string }[] = [
    { value: 'week', label: 'Semaine' },
    { value: 'month', label: 'Mois' },
  ];
  protected readonly view = signal<CoachCalendarView>('week');
  /** A day of the displayed period. */
  protected readonly viewDate = signal(new Date());

  /** First and last day of the displayed period, for its title. */
  protected readonly period = computed(() => {
    const date = this.viewDate();
    const start = this.view() === 'week' ? startOfWeek(date, WEEK) : startOfMonth(date);
    const end = this.view() === 'week' ? endOfWeek(date, WEEK) : endOfMonth(date);
    return { start, end, sameMonth: isSameMonth(start, end) };
  });

  protected setView(view: CoachCalendarView): void {
    this.view.set(view);
  }

  /** Previous (-1) or next (1) week or month. */
  protected move(count: number): void {
    const add = this.view() === 'week' ? addWeeks : addMonths;
    this.viewDate.update((date) => add(date, count));
  }

  protected showToday(): void {
    this.viewDate.set(new Date());
  }
}
