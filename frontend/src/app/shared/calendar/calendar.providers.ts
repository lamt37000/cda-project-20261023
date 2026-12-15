import { EnvironmentProviders, makeEnvironmentProviders } from '@angular/core';
import {
  CalCalendarIntl,
  provideCalendar,
  withDateAdapter,
  withDefaults,
} from '@ascentsparksoftware/angular-calendar';
import { provideDateFnsAdapter } from '@ascentsparksoftware/angular-calendar/date-fns';

/** Fixed words of the calendar; dates and times already follow the locale. */
export class FrenchCalendarIntl extends CalCalendarIntl {
  override allDay = 'Journée';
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
      withDefaults({ locale: 'fr', weekStartsOn: 1 }),
    ),
    { provide: CalCalendarIntl, useClass: FrenchCalendarIntl },
  ]);
}
