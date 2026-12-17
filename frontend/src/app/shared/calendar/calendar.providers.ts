import { formatDate } from '@angular/common';
import { EnvironmentProviders, inject, LOCALE_ID, makeEnvironmentProviders } from '@angular/core';
import {
  CalCalendarA11y,
  CalCalendarIntl,
  CalendarEvent,
  provideCalendar,
  withDateAdapter,
  withDefaults,
  ZonedDateTime,
} from '@ascentsparksoftware/angular-calendar';
import { provideDateFnsAdapter } from '@ascentsparksoftware/angular-calendar/date-fns';
import { CLOSING_MINUTES, OPENING_MINUTES } from '../../models/session.models';

/** Fixed words of the calendar; dates and times already follow the locale. */
export class FrenchCalendarIntl extends CalCalendarIntl {
  override allDay = 'Journée';
}

/** Screen-reader texts of the calendar, in French (dates and times follow the locale). */
export class FrenchCalendarA11y extends CalCalendarA11y {
  private readonly locale = inject(LOCALE_ID);

  /** `timeLabel` of the library is private: same "HH:mm" text, with the app locale. */
  private time(instant: ZonedDateTime): string {
    return formatDate(instant.epochMs, 'HH:mm', this.locale);
  }

  override eventLabel(event: CalendarEvent): string {
    return event.title?.trim() || 'Événement sans titre';
  }

  override moreLabel(count: number): string {
    return count === 1 ? '1 autre événement' : `${count} autres événements`;
  }

  override daySelectedLabel(date: ZonedDateTime): string {
    const label = this.dayLabel(date);
    return label ? `${label} sélectionné` : 'Jour sélectionné';
  }

  override grabbedLabel(event: CalendarEvent): string {
    return (
      `${this.eventLabel(event)} saisi. Flèches haut et bas pour déplacer, ` +
      'Entrée pour déposer, Échap pour annuler.'
    );
  }

  override movedLabel(start: ZonedDateTime): string {
    const time = this.time(start);
    return time ? `Déplacé à ${time}` : 'Déplacé';
  }

  override resizedLabel(end: ZonedDateTime): string {
    const time = this.time(end);
    return time ? `Redimensionné, fin à ${time}` : 'Redimensionné';
  }

  override droppedLabel(event: CalendarEvent, start: ZonedDateTime): string {
    const time = this.time(start);
    const label = this.eventLabel(event);
    return time ? `${label} déplacé à ${time}` : `${label} déplacé`;
  }

  override moveCancelledLabel(event: CalendarEvent): string {
    return `Déplacement annulé. ${this.eventLabel(event)} revient à son horaire d’origine.`;
  }
}

/**
 * Calendar setup shared by every page that shows a calendar.
 *
 * Add it to the `providers` of the routes that need it, not to app.config.ts,
 * so the calendar stays out of the initial bundle.
 */
export function provideAppCalendar(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideCalendar(
      withDateAdapter(provideDateFnsAdapter()),
      // Time grids show the opening hours of the club, where sessions take place
      withDefaults({
        locale: 'fr',
        weekStartsOn: 1,
        dayStartMinutes: OPENING_MINUTES,
        dayEndMinutes: CLOSING_MINUTES,
      }),
    ),
    { provide: CalCalendarIntl, useClass: FrenchCalendarIntl },
    { provide: CalCalendarA11y, useClass: FrenchCalendarA11y },
  ]);
}
