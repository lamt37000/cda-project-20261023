import { TestBed } from '@angular/core/testing';
import {
  CALENDAR_CONFIG,
  CalCalendarA11y,
  CalCalendarIntl,
} from '@ascentsparksoftware/angular-calendar';
import { CLOSING_MINUTES, OPENING_MINUTES } from '../../models/session.models';
import { FrenchCalendarA11y, FrenchCalendarIntl, provideAppCalendar } from './calendar.providers';

describe('provideAppCalendar', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideAppCalendar()] }));

  it('provides the French calendar wording', () => {
    const intl = TestBed.inject(CalCalendarIntl);

    expect(intl).toBeInstanceOf(FrenchCalendarIntl);
    expect(intl.allDay).toBe('Journée');
  });

  it('shows the opening hours of the club, weeks starting on Monday', () => {
    const config = TestBed.inject(CALENDAR_CONFIG);

    expect(config).toEqual(
      expect.objectContaining({
        locale: 'fr',
        weekStartsOn: 1,
        dayStartMinutes: OPENING_MINUTES,
        dayEndMinutes: CLOSING_MINUTES,
      }),
    );
  });

  it('announces drag and drop in French', () => {
    const a11y = TestBed.inject(CalCalendarA11y);
    const event = { id: '1', start: new Date(2026, 10, 12, 9), title: 'Yoga' };

    expect(a11y).toBeInstanceOf(FrenchCalendarA11y);
    expect(a11y.grabbedLabel(event)).toBe(
      'Yoga saisi. Flèches haut et bas pour déplacer, Entrée pour déposer, Échap pour annuler.',
    );
    expect(
      a11y.droppedLabel(event, { epochMs: new Date(2026, 10, 12, 10, 15).getTime() } as never),
    ).toBe('Yoga déplacé à 10:15');
    expect(a11y.moveCancelledLabel({ ...event, title: ' ' })).toBe(
      'Déplacement annulé. Événement sans titre revient à son horaire d’origine.',
    );
  });
});
