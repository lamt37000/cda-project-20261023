import { DatePipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';
import {
  CalendarEvent,
  CalEventTemplate,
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
import { SignedInUser } from '../../../models/auth.models';
import {
  SESSION_STATUS_LABELS,
  Session,
  SessionListItem,
  SessionStatus,
} from '../../../models/session.models';
import { Auth } from '../../../services/auth/auth';
import { SessionService } from '../../../services/data/session/session.service';
import { CALENDAR_ACCENT_COLOR } from '../../../shared/calendar/calendar-theme';
import { SESSION_STATUS_COLORS, sessionToEvent } from '../../../shared/calendar/session-calendar';
import { SessionEditDialog } from '../../../shared/calendar/session-edit-dialog/session-edit-dialog';
import { canEdit } from '../../../shared/calendar/session-rules';
import { ToastService } from '../../../shared/ui/toast/toast.service';

/** Display mode of the calendar (Figma: « Semaine » / « Mois » segment). */
export type CoachCalendarView = 'week' | 'month';

const WEEK = { weekStartsOn: 1 } as const;

/** Marker of the sessions of the signed-in coach (ribbon), styled in shared/calendar/calendar.css. */
export const OWN_SESSION_CLASS = 'app-calendar-event--own';
/** Text marker of those sessions (RGAA 3.1): shown first, so it stays visible when cut. */
export const OWN_SESSION_PREFIX = 'Mon cours';

/**
 * Only the sessions the coach may edit (`canEdit`: their own, unless locked) react to clicks;
 * those of the other coaches are read-only.
 */
function toEvent(session: SessionListItem, user: SignedInUser | null, now: Date): CalendarEvent {
  const event = sessionToEvent(session, !canEdit(session, user, now));
  if (session.professorId !== user?.personId) {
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
 * or by month, with the sessions of the signed-in coach marked. A click on one of them opens it
 * in the dialog, to edit, cancel or restore it.
 */
@Component({
  imports: [
    CalEventTemplate,
    CalMonthView,
    CalTimeGridView,
    DatePipe,
    HlmButton,
    NgIcon,
    SessionEditDialog,
  ],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
  selector: 'app-coach-dashboard',
  templateUrl: './dashboard.html',
})
export class CoachDashboard {
  private readonly auth = inject(Auth);
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);

  private readonly sessions = resource({ loader: () => this.sessionService.getAll() });

  protected readonly loadFailed = computed(() => this.sessions.error() !== undefined);
  /** Every session of the club; those of the signed-in coach are marked, and editable. */
  protected readonly events = computed(() => {
    if (!this.sessions.hasValue()) {
      return [];
    }
    const user = this.auth.user();
    const now = new Date();
    return this.sessions.value().map((session) => toEvent(session, user, now));
  });
  /** PERSONS id of the signed-in coach: the dialog saves their sessions with it. */
  protected readonly personId = computed(() => this.auth.user()?.personId);
  /** The session being edited in the dialog, `null` while it is closed. */
  protected readonly editedSession = signal<Session | null>(null);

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

  /**
   * Opens a session in the dialog, only if the coach may edit it (`canEdit`): read-only events
   * should not be clicked, but the check does not rely on the calendar.
   */
  protected async editSession(id: string): Promise<void> {
    // `value()` throws once the loading failed
    if (!this.sessions.hasValue()) {
      return;
    }
    const item = this.sessions.value().find((session) => String(session.id) === id);
    if (!item || !canEdit(item, this.auth.user(), new Date())) {
      return;
    }
    try {
      const session = await this.sessionService.getById(item.id);
      if (!session) {
        throw new Error(`Session ${id} not found`);
      }
      this.editedSession.set(session);
    } catch {
      this.toast.error("Impossible d'ouvrir la séance.");
      this.sessions.reload();
    }
  }

  /**
   * A click on a session of the week (or Enter and Space: sessions are buttons) opens it.
   * The id is read from the title of the session (`calEventTemplate`).
   */
  protected editClickedSession(event: Event): void {
    const id = (event.target as HTMLElement)
      .closest('.cal-tg__event')
      ?.querySelector('[data-session-id]')
      ?.getAttribute('data-session-id');
    if (id) {
      void this.editSession(id);
    }
  }

  protected closeDialog(): void {
    this.editedSession.set(null);
  }

  protected onSessionSaved(): void {
    this.sessions.reload();
  }
}
