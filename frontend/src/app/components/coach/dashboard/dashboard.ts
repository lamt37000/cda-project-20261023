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
  CLOSING_MINUTES,
  OPENING_MINUTES,
  SESSION_STATUS_LABELS,
  SessionListItem,
  SessionStatus,
} from '../../../models/session.models';
import { Auth } from '../../../services/auth/auth';
import { SessionService } from '../../../services/data/session/session.service';
import { CALENDAR_ACCENT_COLOR } from '../../../shared/calendar/calendar-theme';

/** Display mode of the calendar (Figma: « Semaine » / « Mois » segment). */
export type CoachCalendarView = 'week' | 'month';

/** The calendar needs hex values, not CSS variables: Figma info, gris and erreur. */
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

const WEEK = { weekStartsOn: 1 } as const;

/** Session datetimes have no offset: `new Date()` and the calendar both use the browser time zone. */
function toEvent(session: SessionListItem): CalendarEvent {
  return {
    id: String(session.id),
    title: `${session.courseTitle} · ${session.room} · ${SESSION_STATUS_LABELS[session.status]}`,
    start: new Date(session.startAt),
    end: new Date(session.endAt),
    status: session.status,
    cssClass: STATUS_CLASSES[session.status],
    isReadonly: true,
  };
}

/**
 * Coach home page (US #47 « Consulter la liste des cours »): the sessions the signed-in coach
 * teaches, by week or by month, read-only.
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

  /** Idle (no request) while nobody is signed in. */
  private readonly sessions = resource({
    params: () => this.auth.user()?.personId,
    loader: ({ params }) => this.sessionService.getByProfessor(params),
  });

  protected readonly loadFailed = computed(() => this.sessions.error() !== undefined);
  protected readonly events = computed(() =>
    this.sessions.hasValue() ? this.sessions.value().map(toEvent) : [],
  );

  protected readonly statusColors = STATUS_COLORS;
  protected readonly accentColor = CALENDAR_ACCENT_COLOR;
  protected readonly dayStartMinutes = OPENING_MINUTES;
  protected readonly dayEndMinutes = CLOSING_MINUTES;
  protected readonly legend = (Object.keys(STATUS_COLORS) as SessionStatus[]).map((status) => ({
    label: SESSION_STATUS_LABELS[status],
    color: STATUS_COLORS[status],
  }));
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
