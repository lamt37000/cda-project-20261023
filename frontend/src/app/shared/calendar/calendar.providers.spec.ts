import { TestBed } from '@angular/core/testing';
import { CalCalendarIntl } from '@ascentsparksoftware/angular-calendar';
import { FrenchCalendarIntl, provideAppCalendar } from './calendar.providers';

describe('provideAppCalendar', () => {
  it('provides the French calendar wording', () => {
    TestBed.configureTestingModule({ providers: [provideAppCalendar()] });

    const intl = TestBed.inject(CalCalendarIntl);

    expect(intl).toBeInstanceOf(FrenchCalendarIntl);
    expect(intl.allDay).toBe('Journée');
  });
});
