import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StatCard } from './stat-card';

describe('StatCard', () => {
  let fixture: ComponentFixture<StatCard>;
  let element: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(StatCard);
    element = fixture.nativeElement;
  });

  it('should create', () => {
    fixture.componentRef.setInput('title', 'Test');
    fixture.componentRef.setInput('value', '42');
    fixture.detectChanges();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should display title and value', async () => {
    fixture.componentRef.setInput('title', 'Séances');
    fixture.componentRef.setInput('value', '9');
    await fixture.whenStable();

    expect(element.querySelector('h2')?.textContent).toContain('Séances');
    expect(element.querySelector('p')?.textContent).toContain('9');
  });
});
