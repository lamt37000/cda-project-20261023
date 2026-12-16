import { DatePipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';
import {
  CalendarEvent,
  CalEventTemplate,
  CalTimeGridView,
  EventChange,
  ZonedDateTime,
} from '@ascentsparksoftware/angular-calendar';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight, lucidePlus } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import {
  addDays,
  addHours,
  addMinutes,
  addWeeks,
  format,
  isSameDay,
  roundToNearestMinutes,
  startOfDay,
  startOfHour,
  startOfWeek,
} from 'date-fns';
import {
  CLOSING_MINUTES,
  OPENING_MINUTES,
  Session,
  SESSION_STATUS_LABELS,
  SessionListItem,
  SessionStatus,
} from '../../../models/session.models';
import {
  SessionConflictError,
  SessionService,
} from '../../../services/data/session/session.service';
import { CALENDAR_ACCENT_COLOR } from '../../../shared/calendar/calendar-theme';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { SessionEditDialog } from '../session-edit-dialog/session-edit-dialog';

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

/** Grid of the times picked on the calendar, like its drag snap. */
const SNAP_MINUTES = 15;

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

/**
 * Done sessions cannot change, nor cancelled ones once their end has passed (like a done
 * session): they can no longer be restored or edited.
 */
function isLocked(session: SessionListItem, now: Date): boolean {
  return (
    session.status === 'DONE' ||
    (session.status === 'CANCELLED' && new Date(session.endAt).getTime() <= now.getTime())
  );
}

/** Session datetimes have no offset: `new Date()` and the calendar both use the browser time zone. */
function toEvent(session: SessionListItem, now: Date): CalendarEvent {
  const status = SESSION_STATUS_LABELS[session.status];
  return {
    id: String(session.id),
    title: `${session.courseTitle} · ${session.room} · ${status}`,
    start: new Date(session.startAt),
    end: new Date(session.endAt),
    status: session.status,
    cssClass: STATUS_CLASSES[session.status],
    // A read-only session ignores clicks: cancelled sessions stay clickable until their end,
    // to be edited or restored, and `isAllowedChange` refuses their moves.
    isReadonly: isLocked(session, now),
  };
}

/** Inside the opening hours of a single day, and not in the past. */
function isPlannable(start: Date, end: Date): boolean {
  return (
    isSameDay(start, end) &&
    minutesSinceMidnight(start) >= OPENING_MINUTES &&
    minutesSinceMidnight(end) <= CLOSING_MINUTES &&
    start.getTime() >= Date.now()
  );
}

/**
 * Accepts a move of a planned session that stays on the same day, or the selection of a new
 * time range, both plannable. Resizing is refused: sessions keep their duration.
 */
function isAllowedChange(change: EventChange): boolean {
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
function nextPlannableHour(now: Date): Date {
  const next = startOfHour(addHours(now, 1));
  const minutes = minutesSinceMidnight(next);
  if (minutes < OPENING_MINUTES) {
    return addMinutes(startOfDay(next), OPENING_MINUTES);
  }
  return minutes + 60 > CLOSING_MINUTES
    ? addMinutes(startOfDay(addDays(next, 1)), OPENING_MINUTES)
    : next;
}

/** The previous time is restored when a move fails: the message says why. */
function moveErrorMessage(error: unknown): string {
  if (!(error instanceof SessionConflictError)) {
    return 'Impossible de déplacer la séance : l’horaire précédent est rétabli.';
  }
  return error.resource === 'room'
    ? 'La salle est déjà occupée sur ce créneau : l’horaire précédent est rétabli.'
    : 'Le coach a déjà une séance sur ce créneau : l’horaire précédent est rétabli.';
}

/** Time range of the new session; `end` is set when a range was selected on the calendar. */
type NewSession = { start: Date; end?: Date };

@Component({
  imports: [CalEventTemplate, CalTimeGridView, DatePipe, HlmButton, NgIcon, SessionEditDialog],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight, lucidePlus })],
  selector: 'app-sessions',
  templateUrl: './sessions.html',
  // Sessions keep their duration: hide the resize handles of the calendar
  styles: ':host ::ng-deep .cal-tg__resize { display: none; }',
})
export class Sessions {
  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);

  private readonly sessions = resource({ loader: () => this.sessionService.getAll() });

  protected readonly loadFailed = computed(() => this.sessions.error() !== undefined);
  /** Why the last move was not saved, `null` when it was. */
  protected readonly moveError = signal<string | null>(null);
  /** The range of the session being planned in the dialog, `null` while it is closed. */
  protected readonly newSession = signal<NewSession | null>(null);
  /** The session being edited in the dialog, `null` while it is closed. */
  protected readonly editedSession = signal<Session | null>(null);
  protected readonly events = computed(() => {
    if (!this.sessions.hasValue()) {
      return [];
    }
    const now = new Date();
    return this.sessions.value().map((session) => toEvent(session, now));
  });

  protected readonly statusColors = STATUS_COLORS;
  protected readonly accentColor = CALENDAR_ACCENT_COLOR;
  protected readonly dayStartMinutes = OPENING_MINUTES;
  protected readonly dayEndMinutes = CLOSING_MINUTES;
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

  protected planSession(): void {
    this.newSession.set({ start: nextPlannableHour(new Date()) });
  }

  /** A click on an empty time of the calendar plans a session there, unless it is past. */
  protected planSessionAt(slot: { date: ZonedDateTime }): void {
    const start = roundToNearestMinutes(new Date(slot.date.epochMs), {
      nearestTo: SNAP_MINUTES,
      roundingMethod: 'floor',
    });
    if (start.getTime() >= Date.now()) {
      this.newSession.set({ start });
    }
  }

  /** Opens a planned or cancelled session in the dialog, unless it is locked (`isLocked`). */
  protected async editSession(id: string): Promise<void> {
    // `value()` throws once the loading failed
    if (!this.sessions.hasValue()) {
      return;
    }
    const item = this.sessions.value().find((session) => String(session.id) === id);
    if (!item || isLocked(item, new Date())) {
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
   * F2 on a focused session edits it: with the keyboard, Enter already moves the session.
   * The id is read from the title of the session (`calEventTemplate`).
   */
  protected editFocusedSession(event: Event): void {
    const target = event.target as HTMLElement;
    const id = target
      .closest('.cal-tg__event')
      ?.querySelector('[data-session-id]')
      ?.getAttribute('data-session-id');
    if (id) {
      event.preventDefault();
      void this.editSession(id);
    }
  }

  protected closeDialog(): void {
    this.newSession.set(null);
    this.editedSession.set(null);
  }

  protected onSessionSaved(): void {
    this.sessions.reload();
  }

  /** A range selected on an empty time plans a new session; a moved session is saved. */
  protected onEventChanged(change: EventChange): void {
    if (change.kind === 'create' && change.start && change.end) {
      this.newSession.set({
        start: new Date(change.start.epochMs),
        end: new Date(change.end.epochMs),
      });
    } else if (change.kind === 'move') {
      void this.moveSession(change);
    }
  }

  /** Shows the new time at once, then saves it; reloads the sessions if the save fails. */
  private async moveSession(change: EventChange): Promise<void> {
    if (!change.event || !change.start || !change.end) {
      return;
    }
    const id = Number(change.event.id);
    const startAt = toLocalIso(new Date(change.start.epochMs));
    const endAt = toLocalIso(new Date(change.end.epochMs));

    this.moveError.set(null);
    this.sessions.update((sessions) =>
      sessions?.map((session) => (session.id === id ? { ...session, startAt, endAt } : session)),
    );
    try {
      await this.sessionService.update(id, { startDatetime: startAt, endDatetime: endAt });
    } catch (error) {
      this.moveError.set(moveErrorMessage(error));
      this.sessions.reload();
    }
  }
}
