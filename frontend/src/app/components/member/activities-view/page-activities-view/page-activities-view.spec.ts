import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Activity } from '../../../../models/activity.models';
import { Auth } from '../../../../services/auth/auth';
import { ActivityService } from '../../../../services/data/activity/activity.service';
import { ActivityDialog } from '../activity-dialog/activity-dialog';
import { PageActivitiesView } from './page-activities-view';

const ACTIVITIES: Activity[] = [
  {
    id: 1,
    personId: 1,
    sessionId: null,
    kind: 'FREE',
    title: 'Yoga',
    date: '2026-10-27',
    durationMinutes: 60,
    effort: 2,
    equipmentId: null,
    heartRate: null,
    caloriesBurned: null,
  },
  {
    id: 2,
    personId: 1,
    sessionId: 5,
    kind: 'BOOKED',
    title: 'Cross training',
    date: '2026-10-30',
    durationMinutes: 45,
    effort: 4,
    equipmentId: null,
    heartRate: null,
    caloriesBurned: null,
  },
];

describe('PageActivitiesView', () => {
  let component: PageActivitiesView;
  let fixture: ComponentFixture<PageActivitiesView>;
  let element: HTMLElement;
  let getByPersonId: ReturnType<typeof vi.fn<ActivityService['getByPersonId']>>;

  beforeEach(async () => {
    getByPersonId = vi.fn<ActivityService['getByPersonId']>(async () => ACTIVITIES);

    await TestBed.configureTestingModule({
      imports: [PageActivitiesView],
      providers: [
        {
          provide: ActivityService,
          useValue: {
            getByPersonId,
            getFormOptions: async () => ({ sessions: [], equipment: [] }),
          },
        },
        { provide: Auth, useValue: { user: signal({ personId: 4 }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PageActivitiesView);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the page header', () => {
    expect(element.querySelector('app-container-header')).toBeTruthy();
  });

  it('should display three stat cards', () => {
    expect(element.querySelectorAll('app-stat-card').length).toBe(3);
  });

  it('should display the weekly chart', () => {
    expect(element.querySelector('app-chart-card')).toBeTruthy();
  });

  it('should display the activities from the service, latest first', () => {
    expect(getByPersonId).toHaveBeenCalledWith(4);
    const rows = element.querySelectorAll('app-data-table tbody tr');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Cross training');
    expect(rows[0].textContent).toContain('45 min');
    expect(rows[1].textContent).toContain('Yoga');
  });

  it('should show an error when the activities cannot be loaded', async () => {
    getByPersonId.mockRejectedValue(new Error('offline'));
    fixture = TestBed.createComponent(PageActivitiesView);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Impossible de charger les activités',
    );
  });

  it('should open the dialog, then reload the activities once saved', async () => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    element.querySelector<HTMLButtonElement>('app-container-header button')!.click();
    await fixture.whenStable();

    const dialog = fixture.debugElement.query(By.directive(ActivityDialog));
    dialog.componentInstance.saved.emit();
    await fixture.whenStable();

    expect(getByPersonId).toHaveBeenCalledTimes(2);
  });

  it('should display the goal card in the sidebar', () => {
    expect(element.querySelector('aside app-goal-sidebar')).toBeTruthy();
  });
});
