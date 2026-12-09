import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideFrenchLocale } from '../../../shared/locale';
import { HomePage } from './home-page';
import { MemberHomeData } from './member-home-data';
import {
  ActivityRow,
  BookingRow,
  GoalSummary,
  NextSession,
  SubscriptionSummary,
} from './member-home.models';

function fakeData() {
  return {
    goal: signal<GoalSummary | undefined>({
      title: 'Objectif de la semaine',
      achieved: 2,
      target: 3,
      unit: 'séances / semaine',
      message: "Plus qu'une séance pour l'atteindre",
    }),
    nextSession: signal<NextSession | undefined>({
      course: 'Cross training',
      start: '2026-11-09T09:00:00',
      room: 'Salle 1',
      coach: 'Camille R.',
      status: 'CONFIRMED',
    }),
    subscription: signal<SubscriptionSummary | undefined>({
      name: 'Mensuel',
      endDate: '2026-12-01',
    }),
    bookings: signal<BookingRow[]>([
      {
        id: 1,
        course: 'Cross training',
        start: '2026-11-09T09:00:00',
        room: 'Salle 1',
        status: 'CONFIRMED',
      },
    ]),
    activities: signal<ActivityRow[]>([
      { id: 1, title: 'Cross training', date: '2026-11-02', durationMinutes: 60 },
    ]),
  };
}

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;
  let element: HTMLElement;
  let data: ReturnType<typeof fakeData>;

  beforeEach(async () => {
    data = fakeData();
    await TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [
        provideRouter([]),
        provideFrenchLocale(),
        { provide: MemberHomeData, useValue: data },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    element = fixture.nativeElement as HTMLElement;
  });

  it('should display the title and the sections', () => {
    expect(element.querySelector('h1')?.textContent).toContain('Bonjour !');

    const titles = Array.from(element.querySelectorAll('h2'), (title) => title.textContent?.trim());
    expect(titles).toEqual([
      'Objectif de la semaine',
      'Prochaine séance',
      'Mon abonnement',
      'Mes prochaines réservations',
      'Activité récente',
    ]);
  });

  it('displays the data of MemberHomeData', () => {
    expect(element.querySelector('app-goal-card')?.textContent).toContain('2/3');
    expect(element.textContent).toContain('lun. 9 novembre · 09:00 · Salle 1');
    expect(element.textContent).toContain('Avec Camille R.');
    expect(element.textContent).toContain("Actif jusqu'au 1 décembre 2026");
    expect(element.querySelectorAll('app-upcoming-bookings tbody tr').length).toBe(1);
    expect(element.querySelectorAll('app-recent-activities li').length).toBe(1);
  });

  it('shows the empty states', async () => {
    data.nextSession.set(undefined);
    data.subscription.set(undefined);
    await fixture.whenStable();

    expect(element.textContent).toContain('Aucune séance réservée.');
    expect(element.textContent).toContain('Aucun abonnement actif.');
  });
});
