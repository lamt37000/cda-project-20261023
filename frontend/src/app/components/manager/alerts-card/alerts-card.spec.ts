import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertsCard } from './alerts-card';

describe('AlertsCard', () => {
  let fixture: ComponentFixture<AlertsCard>;

  const element = () => fixture.nativeElement as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlertsCard],
    }).compileComponents();

    fixture = TestBed.createComponent(AlertsCard);
    await fixture.whenStable();
  });

  it('shows the alert messages with their category icons', () => {
    const root = element();

    expect(root.querySelector('h2')?.textContent).toContain('Alertes');
    expect(Array.from(root.querySelectorAll('li')).map((item) => item.textContent?.trim())).toEqual(
      ['Maintenance prévue le 25/04', 'Un abonnement expire dans 3 jours', 'Nouvelle inscription'],
    );
    expect(root.querySelectorAll('ng-icon')).toHaveLength(3);
  });
});
