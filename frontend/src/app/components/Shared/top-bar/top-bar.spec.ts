import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TopBar } from './top-bar';

describe('TopBar', () => {
  let fixture: ComponentFixture<TopBar>;
  const query = (selector: string): HTMLElement | null =>
    fixture.nativeElement.querySelector(selector);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TopBar],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(TopBar);
    await fixture.whenStable();
  });

  it('shows the search field by default and hides it when showSearch is false', async () => {
    expect(query('input[type="search"]')).not.toBeNull();

    fixture.componentRef.setInput('showSearch', false);
    await fixture.whenStable();

    expect(query('input[type="search"]')).toBeNull();
  });

  it('shows no badge when there is no notification', () => {
    expect(query('button span')).toBeNull();
    expect(query('button')?.getAttribute('aria-label')).toBe('Notifications');
  });

  it('shows the number of notifications in a badge', async () => {
    fixture.componentRef.setInput('nbNotification', 3);
    await fixture.whenStable();

    expect(query('button span')?.textContent?.trim()).toBe('3');
    expect(query('button')?.getAttribute('aria-label')).toBe('Notifications, 3 non lue(s)');
  });

  it('caps the badge at 99+', async () => {
    fixture.componentRef.setInput('nbNotification', 150);
    await fixture.whenStable();

    expect(query('button span')?.textContent?.trim()).toBe('99+');
  });

  it('shows the user initials only', () => {
    expect(query('app-user-tag')?.textContent).toContain('LF');
    expect(query('app-user-tag .sr-only')?.textContent?.trim()).toBe('Ludovic FORESTIER');
  });
});
