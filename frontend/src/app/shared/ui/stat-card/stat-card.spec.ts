import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideIcons } from '@ng-icons/core';
import { lucideUsers } from '@ng-icons/lucide';
import { StatCard } from './stat-card';

describe('StatCard', () => {
  let fixture: ComponentFixture<StatCard>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatCard],
      providers: [provideIcons({ lucideUsers })],
    }).compileComponents();

    fixture = TestBed.createComponent(StatCard);
    fixture.componentRef.setInput('icon', 'lucideUsers');
    fixture.componentRef.setInput('label', 'Membres actifs');
    fixture.componentRef.setInput('value', '248');
    fixture.componentRef.setInput('trend', 0.082);
    await fixture.whenStable();
    element = fixture.nativeElement;
  });

  it('displays the label, the value and the icon', () => {
    expect(element.textContent).toContain('Membres actifs');
    expect(element.textContent).toContain('248');
    expect(element.querySelector('ng-icon')).not.toBeNull();
  });

  it('formats a positive trend in green with a plus sign', () => {
    const trend = element.querySelector('p.text-success') as HTMLElement;
    expect(trend.textContent).toContain('+8,2');
    expect(trend.textContent).toContain('%');
    expect(trend.classList).toContain('text-success');
  });

  it('shows a negative trend in red', async () => {
    fixture.componentRef.setInput('trend', -0.03);
    await fixture.whenStable();
    const trend = element.querySelector('p.text-destructive') as HTMLElement;
    expect(trend.textContent).toContain('3');
    expect(trend.classList).toContain('text-destructive');
  });
});
