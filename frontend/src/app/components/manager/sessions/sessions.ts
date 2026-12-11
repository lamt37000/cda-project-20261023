import { DatePipe } from '@angular/common';
import { Component, computed, inject, resource, signal } from '@angular/core';
import { CalendarEvent, CalTimeGridView } from '@ascentsparksoftware/angular-calendar';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { addWeeks, startOfWeek } from 'date-fns';
import {
  SESSION_STATUS_LABELS,
  SessionListItem,
  SessionStatus,
} from '../../../models/session.models';
import { SessionService } from '../../../services/data/session/session.service';

/** The calendar needs hex values: same colors as --warning, --success and --destructive. */
const STATUS_COLORS: Record<SessionStatus, string> = {
  PLANNED: '#f0f569',
  DONE: '#075ff7',
  CANCELLED: '#e83b2e',
};

function currentWeek(): Date {
  return startOfWeek(new Date(), { weekStartsOn: 1 });
}

/** Session datetimes have no offset: `new Date()` and the calendar both use the browser time zone. */
function toEvent(session: SessionListItem): CalendarEvent {
  const status = SESSION_STATUS_LABELS[session.status as SessionStatus];
  return {
    id: String(session.id),
    title: `${session.courseTitle} · ${session.room} · ${status}`,
    start: new Date(session.startAt),
    end: new Date(session.endAt),
    status: session.status,
  };
}

@Component({
  imports: [CalTimeGridView, DatePipe, HlmButton, NgIcon],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
  selector: 'app-sessions',
  templateUrl: './sessions.html',
})
export class Sessions {
  private readonly sessionService = inject(SessionService);

  private readonly sessions = resource({ loader: () => this.sessionService.getAll() });

  protected readonly loadFailed = computed(() => this.sessions.error() !== undefined);
  protected readonly events = computed(() =>
    this.sessions.hasValue() ? this.sessions.value().map(toEvent) : [],
  );

  protected readonly statusColors = STATUS_COLORS;
  protected readonly today = new Date();
  /** Monday of the displayed week. */
  protected readonly week = signal(currentWeek());

  protected moveWeek(count: number): void {
    this.week.update((week) => addWeeks(week, count));
  }

  protected showCurrentWeek(): void {
    this.week.set(currentWeek());
  }
}
