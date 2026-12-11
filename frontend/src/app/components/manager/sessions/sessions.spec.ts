import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  provideCalendar,
  withDateAdapter,
  withDefaults,
} from '@ascentsparksoftware/angular-calendar';
import { provideDateFnsAdapter } from '@ascentsparksoftware/angular-calendar/date-fns';
import { SessionListItem } from '../../../models/session.models';
import { SessionService } from '../../../services/data/session/session.service';
import { Sessions } from './sessions';

const YOGA: SessionListItem = {
  id: 2,
  date: '2026-11-09',
  startAt: '2026-11-09T12:30:00',
  endAt: '2026-11-09T13:30:00',
  courseTitle: 'Yoga',
  room: 'Salle 2',
  duration: '60',
  status: 'PLANNED',
};

async function createPage(
  getAll: () => Promise<SessionListItem[]>,
): Promise<ComponentFixture<Sessions>> {
  TestBed.configureTestingModule({
    providers: [
      { provide: SessionService, useValue: { getAll } },
      provideCalendar(
        withDateAdapter(provideDateFnsAdapter()),
        withDefaults({ locale: 'fr', weekStartsOn: 1 }),
      ),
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
});
