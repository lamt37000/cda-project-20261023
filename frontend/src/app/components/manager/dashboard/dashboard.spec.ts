import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { UserMock } from '../../../services/user-mock';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  let component: Dashboard;
  let fixture: ComponentFixture<Dashboard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Dashboard],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(Dashboard);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the four stat cards with the figures of the user mock', () => {
    const cards = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('app-stat-card'),
    ).map((card) => card.textContent?.replace(/\s+/g, ' '));

    expect(cards).toHaveLength(4);
    expect(cards[0]).toContain('248');
    expect(cards[0]).toContain('Membres actifs');
    expect(cards[1]).toContain('36');
    expect(cards[1]).toContain('Séances cette semaine');
    expect(cards[2]).toMatch(/12\s850\s€/);
    expect(cards[2]).toContain('Recettes du mois');
    expect(cards[3]).toContain('92');
    expect(cards[3]).toContain('Taux d’occupation');
  });

  it('shows the upcoming sessions and alerts cards side by side', () => {
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('app-upcoming-sessions')).not.toBeNull();
    expect(root.querySelector('app-alerts-card')).not.toBeNull();
  });

  it('updates the cards when the mocked figures change', async () => {
    const mock = TestBed.inject(UserMock);
    mock.dashboardStats.update((stats) => ({
      ...stats,
      activeMembers: { value: 300, trend: -0.1 },
    }));
    await fixture.whenStable();

    const first = (fixture.nativeElement as HTMLElement).querySelector('app-stat-card');
    expect(first?.textContent).toContain('300');
    expect(first?.querySelector('.text-destructive')).not.toBeNull();
  });
});
