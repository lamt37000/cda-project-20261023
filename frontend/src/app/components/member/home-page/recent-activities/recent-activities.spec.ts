import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideFrenchLocale } from '../../../../shared/locale';
import { RecentActivities } from './recent-activities';

describe('RecentActivities', () => {
  let fixture: ComponentFixture<RecentActivities>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecentActivities],
      providers: [provideRouter([]), provideFrenchLocale()],
    }).compileComponents();

    fixture = TestBed.createComponent(RecentActivities);
  });

  it('lists the activities', async () => {
    fixture.componentRef.setInput('rows', [
      { id: 1, title: 'Cross training', date: '2026-11-02', durationMinutes: 60 },
    ]);
    await fixture.whenStable();
    const items = (fixture.nativeElement as HTMLElement).querySelectorAll('li');

    expect(items.length).toBe(1);
    expect(items[0].textContent).toContain('lun. 2 nov. · 60 min');
  });

  it('shows an empty state and keeps the record link', async () => {
    fixture.componentRef.setInput('rows', []);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Aucune activité enregistrée.');
    expect(element.querySelector('a')?.textContent).toContain('Enregistrer une activité');
  });
});
