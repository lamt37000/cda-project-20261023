import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HomePage } from './home-page';
import { TODAY } from './member-home.utils';

describe('HomePage', () => {
  let fixture: ComponentFixture<HomePage>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HomePage],
      // Friday 30 October 2026, in the week of the mock activities
      providers: [provideRouter([]), { provide: TODAY, useValue: new Date(2026, 9, 30) }],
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

  it('compares the weekly goal with the recorded activities', () => {
    // 4 mock activities between 26 Oct and 1 Nov, goal of 3 sessions
    expect(element.querySelector('app-goal-card')?.textContent).toContain('4/3');
    expect(element.textContent).toContain('Objectif atteint, bravo !');
  });

  it('shows the next session and the subscription of the member', () => {
    expect(element.textContent).toContain('Lun. 9 novembre · 09:00 · Salle 1');
    expect(element.textContent).toContain('Avec');
    expect(element.textContent).toContain("Actif jusqu'au 1 décembre 2026");
  });

  it('lists only the planned bookings of the member, soonest first', () => {
    const rows = element.querySelectorAll('app-upcoming-bookings tbody tr');
    expect(Array.from(rows, (row) => row.querySelector('td')?.textContent?.trim())).toEqual([
      'Cross training',
      'Musculation',
    ]);
  });

  it('lists the 3 most recent activities with their equipment', () => {
    const items = element.querySelectorAll('app-recent-activities li');
    expect(items.length).toBe(3);
    expect(items[0].textContent).toContain('Ven. 30 oct. · 60 min · ressenti 4/5 · Kettlebell');
  });
});
