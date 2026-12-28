import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Auth } from '../../../../services/auth/auth';
import { ActivityService } from '../../../../services/data/activity/activity.service';
import { RecentActivities } from './recent-activities';

describe('RecentActivities', () => {
  let fixture: ComponentFixture<RecentActivities>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecentActivities],
      providers: [
        {
          provide: ActivityService,
          useValue: { getFormOptions: async () => ({ sessions: [], equipment: [] }) },
        },
        { provide: Auth, useValue: { user: signal({ personId: 4 }) } },
      ],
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

  it('shows an empty state and opens then closes the dialog', async () => {
    fixture.componentRef.setInput('rows', []);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.textContent).toContain('Aucune activité enregistrée.');

    HTMLDialogElement.prototype.showModal = vi.fn();
    element.querySelector('button')!.click();
    await fixture.whenStable();
    const dialog = element.querySelector('dialog')!;
    expect(dialog.textContent).toContain('Enregistrer une activité');

    dialog.dispatchEvent(new Event('close'));
    await fixture.whenStable();
    expect(element.querySelector('dialog')).toBeNull();
  });
});
