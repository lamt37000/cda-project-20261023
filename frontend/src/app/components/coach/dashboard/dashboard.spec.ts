import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SignedInUser } from '../../../models/auth.models';
import { SessionListItem } from '../../../models/session.models';
import { Auth } from '../../../services/auth/auth';
import { SessionService } from '../../../services/data/session/session.service';
import { provideAppCalendar } from '../../../shared/calendar/calendar.providers';
import { CoachDashboard } from './dashboard';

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
  status: 'PLANNED',
};

describe('CoachDashboard', () => {
  afterEach(() => vi.useRealTimers());

  async function createPage(
    getByProfessor: SessionService['getByProfessor'],
    user: SignedInUser | null = COACH,
  ): Promise<ComponentFixture<CoachDashboard>> {
    TestBed.configureTestingModule({
      providers: [
        { provide: Auth, useValue: { user: signal(user) } },
        { provide: SessionService, useValue: { getByProfessor } },
        provideAppCalendar(),
      ],
    });
    const fixture = TestBed.createComponent(CoachDashboard);
    await fixture.whenStable();
    return fixture;
  }

  const text = (fixture: ComponentFixture<CoachDashboard>): string =>
    (fixture.nativeElement as HTMLElement).textContent?.replace(/\s+/g, ' ') ?? '';

  const button = (fixture: ComponentFixture<CoachDashboard>, label: string): HTMLButtonElement =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find(
      (element) =>
        element.textContent?.trim() === label || element.getAttribute('aria-label') === label,
    ) as HTMLButtonElement;

  it('loads the sessions of the signed-in coach and shows them on the week', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 11, 12) });
    const getByProfessor = vi.fn(async () => [YOGA]);

    const fixture = await createPage(getByProfessor);

    expect(getByProfessor).toHaveBeenCalledWith(2);
    expect(text(fixture)).toContain('Tableau de bord');
    expect(text(fixture)).toContain('9 – 15 novembre 2026');
    expect(text(fixture)).toContain('Yoga · Salle 2 · Planifiée');
    expect(fixture.nativeElement.querySelector('cal-time-grid')).not.toBeNull();
  });

  it('does not load anything without a signed-in user', async () => {
    const getByProfessor = vi.fn(async () => []);

    await createPage(getByProfessor, null);

    expect(getByProfessor).not.toHaveBeenCalled();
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
