import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Auth } from '../../../../services/auth/auth';
import { ActivityService } from '../../../../services/data/activity/activity.service';
import { ActivityDialog } from './activity-dialog';

describe('ActivityDialog', () => {
  let fixture: ComponentFixture<ActivityDialog>;
  const saved = vi.fn();
  const service = {
    getFormOptions: vi.fn<ActivityService['getFormOptions']>(),
    create: vi.fn<ActivityService['create']>(),
  };

  const query = (selector: string): HTMLInputElement | null =>
    fixture.nativeElement.querySelector(selector);

  async function fill(id: string, value: string): Promise<void> {
    const element = query(`#${id}`)!;
    element.value = value;
    element.dispatchEvent(new Event('input'));
    element.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function submit(): Promise<void> {
    query('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    vi.resetAllMocks();
    service.getFormOptions.mockResolvedValue({
      sessions: [{ id: 17, title: 'Yoga', start: '2026-12-12T09:00:00', durationMinutes: 60 }],
      equipment: [{ id: 2, name: 'Rameur' }],
    });
    service.create.mockResolvedValue();
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: ActivityService, useValue: service },
        { provide: Auth, useValue: { user: signal({ personId: 4 }) } },
      ],
    });
    fixture = TestBed.createComponent(ActivityDialog);
    fixture.componentInstance.saved.subscribe(saved);
    await fixture.whenStable();
  });

  it('records a free training of the signed-in member', async () => {
    await fill('activity-date', '2026-11-20');
    await fill('activity-duration', '45');
    await fill('activity-effort', '3');
    await fill('activity-equipment', '2');
    await submit();

    expect(service.create).toHaveBeenCalledWith({
      personId: 4,
      sessionId: null,
      date: '2026-11-20',
      durationMinutes: 45,
      effort: 3,
      equipmentId: 2,
      heartRate: null,
      caloriesBurned: null,
    });
    expect(saved).toHaveBeenCalled();
  });

  it('takes the date and the duration of the chosen session', async () => {
    await fill('activity-session', '17');
    await fill('activity-effort', '4');
    expect(query('#activity-date')).toBeNull();
    await submit();

    expect(service.create).toHaveBeenCalledWith(
      expect.objectContaining({ sessionId: 17, date: '2026-12-12T09:00:00', durationMinutes: 60 }),
    );
  });

  it('refuses missing, negative and future values', async () => {
    await fill('activity-date', '2099-01-01');
    await fill('activity-heart-rate', '-1');
    await submit();

    expect(service.create).not.toHaveBeenCalled();
    ['date', 'duration', 'effort', 'heart-rate'].forEach((id) =>
      expect(query(`#activity-${id}-error`)).not.toBeNull(),
    );
  });

  it('shows an error and stays open when saving fails', async () => {
    service.create.mockRejectedValue(new Error('offline'));
    await fill('activity-duration', '45');
    await fill('activity-effort', '3');
    await submit();

    expect(query('[role="alert"]')?.textContent).toContain('a échoué');
    expect(saved).not.toHaveBeenCalled();
  });
});
