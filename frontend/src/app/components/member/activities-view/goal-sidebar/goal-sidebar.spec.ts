import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GoalSidebar } from './goal-sidebar';

describe('GoalSidebar', () => {
  let fixture: ComponentFixture<GoalSidebar>;
  let element: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(GoalSidebar);
    element = fixture.nativeElement;
  });

  it('should create', async () => {
    fixture.componentRef.setInput('label', '3 séances / semaine');
    fixture.componentRef.setInput('endDate', '31 décembre 2026');
    fixture.componentRef.setInput('progress', { done: 2, target: 3, percent: 67 });
    await fixture.whenStable();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should display the goal label and end date', async () => {
    fixture.componentRef.setInput('label', '3 séances / semaine');
    fixture.componentRef.setInput('endDate', '31 décembre 2026');
    fixture.componentRef.setInput('progress', { done: 2, target: 3, percent: 67 });
    await fixture.whenStable();

    expect(element.textContent).toContain('3 séances / semaine');
    expect(element.textContent).toContain('31 décembre 2026');
  });

  it('should display weekly progress', async () => {
    fixture.componentRef.setInput('label', '3 séances / semaine');
    fixture.componentRef.setInput('endDate', '31 décembre 2026');
    fixture.componentRef.setInput('progress', { done: 2, target: 3, percent: 67 });
    await fixture.whenStable();

    expect(element.textContent).toContain('2 sur 3 cette semaine');
  });

  it('should set progress bar width', async () => {
    fixture.componentRef.setInput('label', '3 séances / semaine');
    fixture.componentRef.setInput('endDate', '31 décembre 2026');
    fixture.componentRef.setInput('progress', { done: 2, target: 3, percent: 67 });
    await fixture.whenStable();

    const bar = element.querySelector('.bg-brand-lime') as HTMLElement;
    expect(bar?.style.width).toBe('67%');
  });

  it('should emit editClick when button is clicked', async () => {
    fixture.componentRef.setInput('label', '3 séances / semaine');
    fixture.componentRef.setInput('endDate', '31 décembre 2026');
    fixture.componentRef.setInput('progress', { done: 2, target: 3, percent: 67 });
    await fixture.whenStable();

    let emitted = false;
    fixture.componentInstance.editClick.subscribe(() => (emitted = true));
    element.querySelector('button')?.click();
    expect(emitted).toBe(true);
  });
});
