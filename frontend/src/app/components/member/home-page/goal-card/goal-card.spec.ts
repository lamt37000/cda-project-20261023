import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { GoalCard } from './goal-card';

describe('GoalCard', () => {
  let fixture: ComponentFixture<GoalCard>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GoalCard],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(GoalCard);
  });

  it('shows the goal result with an accessible ring', async () => {
    fixture.componentRef.setInput('progress', {
      title: 'Objectif de la semaine',
      achieved: 2,
      target: 3,
      unit: 'séances / semaine',
      percent: 67,
      message: "Plus qu'une séance pour l'atteindre",
    });
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    const card = element.querySelector('[data-slot="card"]');
    expect(card?.getAttribute('data-variant')).toBe('dark');
    expect(card?.classList).toContain('bg-brand-night');
    expect(element.querySelector('h2')?.textContent).toContain('Objectif de la semaine');
    expect(element.querySelector('[role="img"]')?.getAttribute('aria-label')).toBe(
      '2 sur 3 séances / semaine',
    );
    expect(element.textContent).toContain('2/3');
    expect(element.textContent).toContain("Plus qu'une séance pour l'atteindre");
  });

  it('shows an empty state without goal', async () => {
    fixture.componentRef.setInput('progress', undefined);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Aucun objectif défini');
    expect(element.querySelector('[role="img"]')).toBeNull();
  });
});
