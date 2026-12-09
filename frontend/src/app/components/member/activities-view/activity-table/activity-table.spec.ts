import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivityRow, ActivityTable } from './activity-table';

const ROWS: ActivityRow[] = [
  { id: 1, date: 'Ven. 30 oct.', title: 'Cross training', duration: '60 min', effort: '4 / 5' },
  { id: 2, date: 'Jeu. 29 oct.', title: 'Entraînement libre', duration: '45 min', effort: '3 / 5' },
];

describe('ActivityTable', () => {
  let fixture: ComponentFixture<ActivityTable>;
  let element: HTMLElement;

  beforeEach(() => {
    fixture = TestBed.createComponent(ActivityTable);
    element = fixture.nativeElement;
  });

  it('should create', async () => {
    fixture.componentRef.setInput('rows', ROWS);
    await fixture.whenStable();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should display a row per activity', async () => {
    fixture.componentRef.setInput('rows', ROWS);
    await fixture.whenStable();

    const rows = element.querySelectorAll('tbody tr');
    expect(rows.length).toBe(2);
  });

  it('should show activity details in columns', async () => {
    fixture.componentRef.setInput('rows', ROWS);
    await fixture.whenStable();

    const firstRow = element.querySelector('tbody tr');
    expect(firstRow?.textContent).toContain('Cross training');
    expect(firstRow?.textContent).toContain('60 min');
    expect(firstRow?.textContent).toContain('4 / 5');
  });

  it('should show a Finalisée badge for each row', async () => {
    fixture.componentRef.setInput('rows', ROWS);
    await fixture.whenStable();

    const badges = element.querySelectorAll('[hlmbadge]');
    expect(badges.length).toBe(2);
  });
});
