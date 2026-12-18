import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import {
  CalendarEvent,
  CalTimeGridView,
  EventChange,
  ZonedDateTime,
} from '@ascentsparksoftware/angular-calendar';
import { Session, SessionListItem } from '../../../models/session.models';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import {
  SessionConflictError,
  SessionService,
} from '../../../services/data/session/session.service';
import { provideAppCalendar } from '../../../shared/calendar/calendar.providers';
import { SessionEditDialog } from '../../../shared/calendar/session-edit-dialog/session-edit-dialog';
import { Sessions } from './sessions';

const YOGA: SessionListItem = {
  id: 2,
  startAt: '2026-11-09T12:30:00',
  endAt: '2026-11-09T13:30:00',
  courseTitle: 'Yoga',
  room: 'Salle 2',
  professorId: 2,
  status: 'PLANNED',
};

/** In the future of the fake "now" (Wednesday 11 November 2026, 10:00). */
const PILATES: SessionListItem = {
  id: 3,
  startAt: '2026-11-12T18:00:00',
  endAt: '2026-11-12T19:00:00',
  courseTitle: 'Pilates',
  room: 'Salle 1',
  professorId: 2,
  status: 'PLANNED',
};

async function createPage(
  getAll: () => Promise<SessionListItem[]>,
  update: SessionService['update'] = vi.fn(),
  getById: SessionService['getById'] = vi.fn(),
): Promise<ComponentFixture<Sessions>> {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: SessionService,
        useValue: {
          getAll,
          update,
          getById,
          getFormOptions: async () => ({ courses: [], rooms: [], coaches: [] }),
          create: vi.fn(),
        },
      },
      provideAppCalendar(),
    ],
  });
  const fixture = TestBed.createComponent(Sessions);
  await fixture.whenStable();
  return fixture;
}

const eventTooltips = (fixture: ComponentFixture<Sessions>): (string | null)[] =>
  Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.cal-tg__event')).map((event) =>
    event.getAttribute('title'),
  );

async function click(fixture: ComponentFixture<Sessions>, label: string): Promise<void> {
  const buttons = Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button'));
  buttons
    .find((b) => b.getAttribute('aria-label') === label || b.textContent.trim() === label)
    ?.click();
  await fixture.whenStable();
}

/** Drags an event with the keyboard: grab, press each key, then drop. */
async function dragWithKeyboard(
  fixture: ComponentFixture<Sessions>,
  course: string,
  keys: { key: string; shiftKey?: boolean }[],
): Promise<void> {
  const events = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('.cal-tg__event'));
  const event = events.find((element) => element.getAttribute('title')?.startsWith(course));
  for (const init of [{ key: 'Enter' }, ...keys, { key: 'Enter' }]) {
    event?.dispatchEvent(new KeyboardEvent('keydown', { ...init, bubbles: true }));
    fixture.detectChanges();
  }
  await fixture.whenStable();
}

const ONE_HOUR_DOWN = Array.from({ length: 4 }, () => ({ key: 'ArrowDown' }));

describe('Sessions', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 11, 10) });
  });

  afterEach(() => vi.useRealTimers());

  it('displays the sessions of the current week at their local time', async () => {
    const fixture = await createPage(async () => [YOGA]);

    expect(fixture.nativeElement.textContent).toContain('Semaine du 9 novembre 2026');
    expect(eventTooltips(fixture)).toEqual(['Yoga · Salle 2 · Planifiée · 12:30–13:30']);
  });

  it('starts the week on Monday, in French', async () => {
    const fixture = await createPage(async () => []);

    const header = fixture.nativeElement.querySelector('[role="columnheader"]');
    expect(header.textContent).toContain('lun.');
    expect(header.textContent).toContain('9');
  });

  it('moves between the weeks and comes back to the current one', async () => {
    const fixture = await createPage(async () => [YOGA]);

    await click(fixture, 'Semaine suivante');
    expect(fixture.nativeElement.textContent).toContain('Semaine du 16 novembre 2026');
    expect(eventTooltips(fixture)).toEqual([]);

    await click(fixture, 'Semaine précédente');
    await click(fixture, 'Semaine précédente');
    expect(fixture.nativeElement.textContent).toContain('Semaine du 2 novembre 2026');

    await click(fixture, "Aujourd'hui");
    expect(eventTooltips(fixture).length).toBe(1);
  });

  it('displays an error when the loading fails', async () => {
    const fixture = await createPage(() => Promise.reject(new Error('failed')));

    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
  });

  describe('drag and drop', () => {
    it('moves a planned session to another time of the same day and saves it', async () => {
      const update = vi.fn<SessionService['update']>();
      const fixture = await createPage(async () => [PILATES], update);

      await dragWithKeyboard(fixture, 'Pilates', ONE_HOUR_DOWN);

      expect(update).toHaveBeenCalledExactlyOnceWith(3, {
        startDatetime: '2026-11-12T19:00:00',
        endDatetime: '2026-11-12T20:00:00',
      });
      expect(eventTooltips(fixture)).toEqual(['Pilates · Salle 1 · Planifiée · 19:00–20:00']);
      expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
    });

    it.each(['DONE', 'CANCELLED'] as const)('does not move a session %s', async (status) => {
      const update = vi.fn<SessionService['update']>();
      const fixture = await createPage(async () => [{ ...PILATES, status }], update);

      await dragWithKeyboard(fixture, 'Pilates', ONE_HOUR_DOWN);

      expect(update).not.toHaveBeenCalled();
    });

    it('does not move a session into the past', async () => {
      const update = vi.fn<SessionService['update']>();
      const fixture = await createPage(async () => [YOGA], update);

      await dragWithKeyboard(fixture, 'Yoga', ONE_HOUR_DOWN);

      expect(update).not.toHaveBeenCalled();
      expect(eventTooltips(fixture)).toEqual(['Yoga · Salle 2 · Planifiée · 12:30–13:30']);
    });

    it('keeps the duration of the session (no resize)', async () => {
      const update = vi.fn<SessionService['update']>();
      const fixture = await createPage(async () => [PILATES], update);

      await dragWithKeyboard(fixture, 'Pilates', [{ key: 'ArrowDown', shiftKey: true }]);

      expect(update).not.toHaveBeenCalled();
    });

    it('restores the previous time and displays an error when the save fails', async () => {
      const getAll = vi.fn(async () => [PILATES]);
      const fixture = await createPage(getAll, () => Promise.reject(new Error('failed')));

      await dragWithKeyboard(fixture, 'Pilates', ONE_HOUR_DOWN);
      await fixture.whenStable();

      expect(getAll).toHaveBeenCalledTimes(2);
      expect(eventTooltips(fixture)).toEqual(['Pilates · Salle 1 · Planifiée · 18:00–19:00']);
      expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
        'Impossible de déplacer la séance',
      );
    });

    it.each([
      ['room', 'La salle est déjà occupée sur ce créneau'],
      ['coach', 'Le coach a déjà une séance sur ce créneau'],
    ] as const)(
      'explains that the %s is taken and restores the previous time',
      async (resource, message) => {
        const fixture = await createPage(
          async () => [PILATES],
          () => Promise.reject(new SessionConflictError(resource)),
        );

        await dragWithKeyboard(fixture, 'Pilates', ONE_HOUR_DOWN);
        await fixture.whenStable();

        expect(eventTooltips(fixture)).toEqual(['Pilates · Salle 1 · Planifiée · 18:00–19:00']);
        expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
          message,
        );
      },
    );
  });

  describe('readability (RGAA 3.2)', () => {
    /** WCAG contrast ratio of two `#rrggbb` colors. */
    function contrast(a: string, b: string): number {
      const luminance = (hex: string) => {
        const [r, g, bl] = [1, 3, 5]
          .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
          .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
        return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
      };
      const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (light + 0.05) / (dark + 0.05);
    }

    const token = (fixture: ComponentFixture<Sessions>, name: string): string =>
      (fixture.nativeElement.querySelector('cal-time-grid') as HTMLElement).style
        .getPropertyValue(name)
        .trim();

    it('uses the brand accent, so the today badge text reaches 4.5:1', async () => {
      const fixture = await createPage(async () => []);

      expect(token(fixture, '--cal-accent')).toBe('#131f32');
      expect(contrast(token(fixture, '--cal-accent-ink'), '#131f32')).toBeGreaterThanOrEqual(4.5);
    });

    it('marks the done and cancelled sessions besides their color (RGAA 3.1)', async () => {
      const fixture = await createPage(async () => [
        PILATES,
        { ...YOGA, id: 4, status: 'DONE' },
        {
          ...YOGA,
          id: 5,
          status: 'CANCELLED',
          startAt: '2026-11-10T09:00:00',
          endAt: '2026-11-10T10:00:00',
        },
      ]);

      const classes = Array.from<HTMLElement>(
        fixture.nativeElement.querySelectorAll('.cal-tg__event'),
      ).map((event) => event.getAttribute('title')?.split(' · ')[2] + ' ' + event.className);

      expect(classes.find((c) => c.startsWith('Planifiée'))).not.toContain('app-calendar-event');
      expect(classes.find((c) => c.startsWith('Terminée'))).toContain('app-calendar-event--done');
      expect(classes.find((c) => c.startsWith('Annulée'))).toContain(
        'app-calendar-event--cancelled',
      );
    });

    it.each(['planned', 'done', 'cancelled'])(
      'writes the %s sessions with a text contrast of at least 4.5:1',
      async (status) => {
        const fixture = await createPage(async () => []);

        const fill = token(fixture, `--cal-event-${status}`);
        const ink = token(fixture, `--cal-event-${status}-ink`);
        expect(contrast(fill, ink)).toBeGreaterThanOrEqual(4.5);
      },
    );
  });

  describe('planning a new session', () => {
    beforeEach(() => {
      HTMLDialogElement.prototype.showModal = vi.fn();
      HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
        this.dispatchEvent(new Event('close'));
      });
    });

    const grid = (fixture: ComponentFixture<Sessions>): CalTimeGridView =>
      fixture.debugElement.query(By.directive(CalTimeGridView)).componentInstance;

    const zoned = (date: Date): ZonedDateTime => ({ epochMs: date.getTime() }) as ZonedDateTime;

    /** The open dialog, or `undefined`. */
    const dialog = (fixture: ComponentFixture<Sessions>): SessionEditDialog | undefined =>
      fixture.debugElement.query(By.directive(SessionEditDialog))?.componentInstance;

    it('opens the dialog on the next full hour with the « Nouvelle séance » button', async () => {
      const fixture = await createPage(async () => []);

      await click(fixture, 'Nouvelle séance');

      expect(dialog(fixture)?.start()).toEqual(new Date(2026, 10, 11, 11));
      expect(dialog(fixture)?.end()).toBeUndefined();
    });

    it('opens the dialog on the clicked time, rounded down to the quarter hour', async () => {
      const fixture = await createPage(async () => []);

      grid(fixture).slotSelected.emit({
        date: zoned(new Date(2026, 10, 12, 14, 52)),
        minutes: 14 * 60 + 52,
      });
      await fixture.whenStable();

      expect(dialog(fixture)?.start()).toEqual(new Date(2026, 10, 12, 14, 45));
    });

    it('ignores a click on a past time', async () => {
      const fixture = await createPage(async () => []);

      grid(fixture).slotSelected.emit({
        date: zoned(new Date(2026, 10, 10, 14)),
        minutes: 14 * 60,
      });
      await fixture.whenStable();

      expect(dialog(fixture)).toBeUndefined();
    });

    it('opens the dialog on a range selected by dragging on an empty time', async () => {
      const fixture = await createPage(async () => []);
      const change: EventChange = {
        kind: 'create',
        event: null,
        start: zoned(new Date(2026, 10, 12, 9)),
        end: zoned(new Date(2026, 10, 12, 10, 30)),
      };

      expect(grid(fixture).validateChange()?.(change)).toBe(true);
      grid(fixture).eventChanged.emit(change);
      await fixture.whenStable();

      expect(dialog(fixture)?.start()).toEqual(new Date(2026, 10, 12, 9));
      expect(dialog(fixture)?.end()).toEqual(new Date(2026, 10, 12, 10, 30));
    });

    it('refuses to select a range in the past or outside the opening hours', async () => {
      const fixture = await createPage(async () => []);
      const select = (start: Date, end: Date) =>
        grid(fixture).validateChange()?.({
          kind: 'create',
          event: null,
          start: zoned(start),
          end: zoned(end),
        });

      expect(select(new Date(2026, 10, 10, 9), new Date(2026, 10, 10, 10))).toBe(false);
      expect(select(new Date(2026, 10, 12, 22), new Date(2026, 10, 12, 23, 30))).toBe(false);
    });

    it('reloads the sessions once the new one is saved, and closes the dialog', async () => {
      const getAll = vi.fn(async () => []);
      const fixture = await createPage(getAll);
      await click(fixture, 'Nouvelle séance');

      dialog(fixture)?.saved.emit();
      dialog(fixture)?.closed.emit();
      await fixture.whenStable();

      expect(getAll).toHaveBeenCalledTimes(2);
      expect(dialog(fixture)).toBeUndefined();
    });
  });

  describe('editing a session', () => {
    beforeEach(() => {
      HTMLDialogElement.prototype.showModal = vi.fn();
      HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
        this.dispatchEvent(new Event('close'));
      });
    });

    /** The full session of PILATES, as `getById` returns it. */
    const PILATES_SESSION: Session = {
      id: 3,
      courseId: 6,
      roomId: 1,
      professorId: 2,
      startDatetime: PILATES.startAt,
      endDatetime: PILATES.endAt,
      capacity: 15,
      cancelledAt: null,
      status: 'PLANNED',
    };

    const grid = (fixture: ComponentFixture<Sessions>): CalTimeGridView =>
      fixture.debugElement.query(By.directive(CalTimeGridView)).componentInstance;

    const dialog = (fixture: ComponentFixture<Sessions>): SessionEditDialog | undefined =>
      fixture.debugElement.query(By.directive(SessionEditDialog))?.componentInstance;

    async function clickSession(fixture: ComponentFixture<Sessions>, id: number): Promise<void> {
      grid(fixture).eventClicked.emit({ event: { id: String(id) } as CalendarEvent });
      await fixture.whenStable();
    }

    it('opens the dialog on the clicked planned session', async () => {
      const getById = vi.fn(async () => PILATES_SESSION);
      const fixture = await createPage(async () => [PILATES], vi.fn(), getById);

      await clickSession(fixture, 3);

      expect(getById).toHaveBeenCalledWith(3);
      expect(dialog(fixture)?.session()).toEqual(PILATES_SESSION);
    });

    it('opens a cancelled session too, to edit or restore it', async () => {
      const cancelled: Session = {
        ...PILATES_SESSION,
        cancelledAt: '2026-11-10T08:00:00',
        status: 'CANCELLED',
      };
      const getById = vi.fn(async () => cancelled);
      const fixture = await createPage(
        async () => [{ ...PILATES, status: 'CANCELLED' }],
        vi.fn(),
        getById,
      );

      await clickSession(fixture, 3);

      expect(dialog(fixture)?.session()).toEqual(cancelled);
    });

    it('does not edit a session that is done', async () => {
      const getById = vi.fn(async () => PILATES_SESSION);
      const fixture = await createPage(
        async () => [{ ...PILATES, status: 'DONE' }],
        vi.fn(),
        getById,
      );

      await clickSession(fixture, 3);

      expect(getById).not.toHaveBeenCalled();
      expect(dialog(fixture)).toBeUndefined();
    });

    it('does not edit a cancelled session that is over', async () => {
      const getById = vi.fn(async () => PILATES_SESSION);
      const fixture = await createPage(
        async () => [{ ...YOGA, status: 'CANCELLED' }],
        vi.fn(),
        getById,
      );

      await clickSession(fixture, 2);

      expect(getById).not.toHaveBeenCalled();
      expect(dialog(fixture)).toBeUndefined();
    });

    it('makes the done and the past cancelled sessions read-only', async () => {
      const fixture = await createPage(async () => [
        { ...YOGA, status: 'CANCELLED' },
        { ...PILATES, status: 'CANCELLED' },
        { ...PILATES, id: 4, status: 'PLANNED' },
        { ...YOGA, id: 5, status: 'DONE' },
      ]);

      const readonly = grid(fixture)
        .events()
        .map((event) => [event.id, event.isReadonly]);
      expect(readonly).toEqual([
        ['2', true],
        ['3', false],
        ['4', false],
        ['5', true],
      ]);
    });

    it('opens nothing while the sessions failed to load', async () => {
      const getById = vi.fn(async () => PILATES_SESSION);
      const fixture = await createPage(
        async () => {
          throw new Error('offline');
        },
        vi.fn(),
        getById,
      );

      await clickSession(fixture, 3);

      expect(getById).not.toHaveBeenCalled();
      expect(dialog(fixture)).toBeUndefined();
    });

    it('edits the focused session with F2, since Enter moves it', async () => {
      const getById = vi.fn(async () => PILATES_SESSION);
      const fixture = await createPage(async () => [PILATES], vi.fn(), getById);

      const event = fixture.nativeElement.querySelector('.cal-tg__event') as HTMLElement;
      event.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true }));
      await fixture.whenStable();

      expect(getById).toHaveBeenCalledWith(3);
      expect(dialog(fixture)?.session()).toEqual(PILATES_SESSION);
    });

    it('tells when the session cannot be opened and reloads the calendar', async () => {
      const getAll = vi.fn(async () => [PILATES]);
      const fixture = await createPage(getAll, vi.fn(), async () => undefined);

      await clickSession(fixture, 3);

      expect(dialog(fixture)).toBeUndefined();
      expect(getAll).toHaveBeenCalledTimes(2);
      expect(
        TestBed.inject(ToastService)
          .toasts()
          .map((toast) => toast.message),
      ).toEqual(["Impossible d'ouvrir la séance."]);
    });

    it('reloads the sessions once the changes are saved, and closes the dialog', async () => {
      const getAll = vi.fn(async () => [PILATES]);
      const fixture = await createPage(getAll, vi.fn(), async () => PILATES_SESSION);
      await clickSession(fixture, 3);

      dialog(fixture)?.saved.emit();
      dialog(fixture)?.closed.emit();
      await fixture.whenStable();

      expect(getAll).toHaveBeenCalledTimes(2);
      expect(dialog(fixture)).toBeUndefined();
    });
  });
});
