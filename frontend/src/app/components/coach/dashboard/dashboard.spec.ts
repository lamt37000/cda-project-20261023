import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SignedInUser } from '../../../models/auth.models';
import { SessionListItem } from '../../../models/session.models';
import { Auth } from '../../../services/auth/auth';
import { SessionService } from '../../../services/data/session/session.service';
import { provideAppCalendar } from '../../../shared/calendar/calendar.providers';
import { CoachDashboard, OWN_SESSION_CLASS } from './dashboard';

const COACH: SignedInUser = {
  id: 4,
  personId: 2,
  firstName: 'Jean',
  lastName: 'Dupont',
  email: 'jean.dupont@example.com',
  roles: ['COACH'],
};

const YOGA: SessionListItem = {
  id: 7,
  startAt: '2026-11-10T08:00:00',
  endAt: '2026-11-10T09:30:00',
  courseTitle: 'Yoga',
  room: 'Salle 2',
  professorId: 2,
  status: 'PLANNED',
};

/** Taught by another coach. */
const PILATES: SessionListItem = {
  id: 8,
  startAt: '2026-11-12T18:00:00',
  endAt: '2026-11-12T19:00:00',
  courseTitle: 'Pilates',
  room: 'Salle 1',
  professorId: 6,
  status: 'PLANNED',
};

describe('CoachDashboard', () => {
  afterEach(() => vi.useRealTimers());

  async function createPage(
    getAll: SessionService['getAll'],
    user: SignedInUser | null = COACH,
  ): Promise<ComponentFixture<CoachDashboard>> {
    TestBed.configureTestingModule({
      providers: [
        { provide: Auth, useValue: { user: signal(user) } },
        { provide: SessionService, useValue: { getAll } },
        provideAppCalendar(),
      ],
    });
    const fixture = TestBed.createComponent(CoachDashboard);
    await fixture.whenStable();
    return fixture;
  }

  const text = (fixture: ComponentFixture<CoachDashboard>): string =>
    (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ') ?? '';

  const eventElements = (fixture: ComponentFixture<CoachDashboard>): HTMLElement[] =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.cal-tg__event'));

  const button = (fixture: ComponentFixture<CoachDashboard>, label: string): HTMLButtonElement =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find(
      (element) =>
        element.textContent?.trim() === label || element.getAttribute('aria-label') === label,
    ) as HTMLButtonElement;

  it('shows every session of the club on the week', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 11, 12) });
    const getAll = vi.fn(async () => [YOGA, PILATES]);

    const fixture = await createPage(getAll);

    expect(getAll).toHaveBeenCalledOnce();
    expect(text(fixture)).toContain('Tableau de bord');
    expect(text(fixture)).toContain('9 – 15 novembre 2026');
    expect(text(fixture)).toContain('Yoga · Salle 2 · Planifiée');
    expect(text(fixture)).toContain('Pilates · Salle 1 · Planifiée');
    expect(fixture.nativeElement.querySelector('cal-time-grid')).not.toBeNull();
  });

  it('marks the sessions of the signed-in coach, with a text and a class', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 11, 12) });
    const fixture = await createPage(async () => [YOGA, PILATES]);

    const own = eventElements(fixture).filter((element) =>
      element.classList.contains(OWN_SESSION_CLASS),
    );
    expect(own).toHaveLength(1);
    expect(own[0].getAttribute('aria-label')).toBe('Mon cours · Yoga · Salle 2 · Planifiée');
    expect(own[0].textContent?.trim()).toBe('Mon cours · Yoga · Salle 2 · Planifiée');
    expect(text(fixture)).not.toContain('Mon cours · Pilates');
  });

  it('keeps the status marker of an own cancelled session', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 11, 12) });
    const fixture = await createPage(async () => [{ ...YOGA, status: 'CANCELLED' as const }]);

    const [event] = eventElements(fixture);
    expect(event.classList).toContain(OWN_SESSION_CLASS);
    expect(event.classList).toContain('app-calendar-event--cancelled');
  });

  it('marks no session without a signed-in user', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 11, 12) });
    const fixture = await createPage(async () => [YOGA], null);

    expect(text(fixture)).toContain('Yoga · Salle 2 · Planifiée');
    expect(fixture.nativeElement.querySelector(`.${OWN_SESSION_CLASS}`)).toBeNull();
  });

  it('moves to the previous and next week', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 11, 12) });
    const fixture = await createPage(async () => []);

    button(fixture, 'Semaine suivante').click();
    await fixture.whenStable();
    expect(text(fixture)).toContain('16 – 22 novembre 2026');

    button(fixture, 'Semaine précédente').click();
    button(fixture, 'Semaine précédente').click();
    await fixture.whenStable();
    expect(text(fixture)).toContain('2 – 8 novembre 2026');
  });

  it('names both months of a week across two months', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 1, 12) });
    const fixture = await createPage(async () => []);

    expect(text(fixture)).toContain('30 nov. – 6 déc. 2026');
  });

  it('switches to the month view and moves by month', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 11, 12) });
    const fixture = await createPage(async () => [YOGA]);

    button(fixture, 'Mois').click();
    await fixture.whenStable();

    expect(button(fixture, 'Mois').getAttribute('aria-pressed')).toBe('true');
    expect(button(fixture, 'Semaine').getAttribute('aria-pressed')).toBe('false');
    expect(fixture.nativeElement.querySelector('cal-month-view')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('cal-time-grid')).toBeNull();
    expect(text(fixture)).toContain('novembre 2026');

    button(fixture, 'Mois suivant').click();
    await fixture.whenStable();
    expect(text(fixture)).toContain('décembre 2026');
  });

  it('shows the legend of the statuses', async () => {
    const fixture = await createPage(async () => []);

    const legend = fixture.nativeElement.querySelector('[aria-label="Légende"]') as HTMLElement;
    expect(legend.textContent?.replace(/\s+/g, ' ')).toContain('Planifiée Terminée Annulée');
  });

  it('tells when the sessions cannot be loaded', async () => {
    const fixture = await createPage(() => Promise.reject(new Error('failed')));

    expect(
      (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent,
    ).toContain('Impossible de charger vos cours.');
  });
});
