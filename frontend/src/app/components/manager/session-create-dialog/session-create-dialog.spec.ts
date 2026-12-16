import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Session, SessionFormOptions } from '../../../models/session.models';
import {
  SessionConflictError,
  SessionService,
} from '../../../services/data/session/session.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { SessionCreateDialog } from './session-create-dialog';

const OPTIONS: SessionFormOptions = {
  courses: [
    { id: 4, name: 'Yoga', durationMinutes: 60, maxCapacity: 12 },
    { id: 5, name: 'Zumba', durationMinutes: 30, maxCapacity: 25 },
  ],
  rooms: [
    { id: 1, label: 'Salle 1', capacity: 12 },
    { id: 3, label: 'Salle principale', capacity: 30 },
  ],
  coaches: [{ id: 2, name: 'Sophie Martin' }],
};

/** Thursday 12 November 2026, 18:00: in the future of the fake "now". */
const START = new Date(2026, 10, 12, 18);

describe('SessionCreateDialog', () => {
  let create: Mock<SessionService['create']>;

  async function createDialog(end?: Date): Promise<ComponentFixture<SessionCreateDialog>> {
    const service: SessionService = {
      getAll: vi.fn(),
      getById: vi.fn(),
      getFormOptions: async () => OPTIONS,
      create,
      update: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [SessionCreateDialog],
      providers: [{ provide: SessionService, useValue: service }],
    });
    const fixture = TestBed.createComponent(SessionCreateDialog);
    fixture.componentRef.setInput('start', START);
    fixture.componentRef.setInput('end', end);
    await fixture.whenStable();
    return fixture;
  }

  function field(fixture: ComponentFixture<SessionCreateDialog>, id: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
  }

  async function choose(
    fixture: ComponentFixture<SessionCreateDialog>,
    id: string,
    value: string,
  ): Promise<void> {
    const select = field(fixture, id);
    select.value = value;
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function type(
    fixture: ComponentFixture<SessionCreateDialog>,
    id: string,
    value: string,
  ): Promise<void> {
    const input = field(fixture, id);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function fillIn(fixture: ComponentFixture<SessionCreateDialog>): Promise<void> {
    await choose(fixture, 'session-course', '4');
    await choose(fixture, 'session-room', '1');
    await choose(fixture, 'session-coach', '2');
  }

  async function submit(fixture: ComponentFixture<SessionCreateDialog>): Promise<void> {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  const alerts = (fixture: ComponentFixture<SessionCreateDialog>): string[] =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('[role="alert"]')).map((alert) =>
      alert.textContent.trim(),
    );

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 11, 10) });
    create = vi.fn(async (data) => ({ id: 99, ...data, status: 'PLANNED' }) as Session);
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.dispatchEvent(new Event('close'));
    });
  });

  afterEach(() => vi.useRealTimers());

  it('opens as a modal on the selected time, with the choices of the form', async () => {
    const fixture = await createDialog();

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(field(fixture, 'session-date').value).toBe('2026-11-12');
    expect(field(fixture, 'session-start').value).toBe('18:00');
    expect(field(fixture, 'session-end').value).toBe('19:00');
    const courses = Array.from<HTMLOptionElement>(
      fixture.nativeElement.querySelectorAll('#session-course option'),
    ).map((option) => option.textContent.trim());
    expect(courses).toEqual(['Choisir un cours', 'Yoga (60 min)', 'Zumba (30 min)']);
  });

  it('takes the duration and the capacity of the course, within the capacity of the room', async () => {
    const fixture = await createDialog();

    await choose(fixture, 'session-course', '5');
    expect(field(fixture, 'session-end').value).toBe('18:30');
    expect(field(fixture, 'session-capacity').value).toBe('25');

    // Salle 1 holds 12 people only
    await choose(fixture, 'session-room', '1');
    expect(field(fixture, 'session-capacity').value).toBe('12');
  });

  it('keeps the end of a range selected on the calendar', async () => {
    const fixture = await createDialog(new Date(2026, 10, 12, 19, 30));

    await choose(fixture, 'session-course', '5');

    expect(field(fixture, 'session-end').value).toBe('19:30');
  });

  it('plans the session and closes', async () => {
    const fixture = await createDialog();
    const saved = vi.fn();
    const closed = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    fixture.componentInstance.closed.subscribe(closed);

    await fillIn(fixture);
    await submit(fixture);

    expect(create).toHaveBeenCalledWith({
      courseId: 4,
      roomId: 1,
      professorId: 2,
      startDatetime: '2026-11-12T18:00:00',
      endDatetime: '2026-11-12T19:00:00',
      capacity: 12,
      cancelledAt: null,
    });
    expect(saved).toHaveBeenCalled();
    expect(closed).toHaveBeenCalled();
    expect(
      TestBed.inject(ToastService)
        .toasts()
        .map((toast) => toast.message),
    ).toEqual(['La séance « Yoga » a été planifiée.']);
  });

  it('requires the course, the room and the coach', async () => {
    const fixture = await createDialog();

    await submit(fixture);

    expect(create).not.toHaveBeenCalled();
    expect(alerts(fixture)).toEqual([
      'Le cours est obligatoire.',
      'La salle est obligatoire.',
      'Le coach est obligatoire.',
      'La capacité est obligatoire.',
    ]);
  });

  it('refuses a session in the past, outside the opening hours or ending before it starts', async () => {
    const fixture = await createDialog();
    await fillIn(fixture);

    await type(fixture, 'session-date', '2026-11-10');
    await type(fixture, 'session-end', '17:00');
    await submit(fixture);
    expect(alerts(fixture)).toEqual([
      'La séance ne peut pas commencer dans le passé.',
      "L'heure de fin doit être après l'heure de début.",
    ]);

    await type(fixture, 'session-date', '2026-11-12');
    await type(fixture, 'session-start', '05:30');
    await type(fixture, 'session-end', '23:30');
    expect(alerts(fixture)).toEqual([
      'La séance commence à 06:00 au plus tôt.',
      'La séance se termine à 23:00 au plus tard.',
    ]);
    expect(create).not.toHaveBeenCalled();
  });

  it('refuses more people than the room holds', async () => {
    const fixture = await createDialog();
    await fillIn(fixture);

    await type(fixture, 'session-capacity', '20');
    await submit(fixture);

    expect(alerts(fixture)).toEqual(['La salle accueille 12 personnes au maximum.']);
    expect(create).not.toHaveBeenCalled();
  });

  it('explains why the session cannot be planned', async () => {
    create.mockRejectedValueOnce(new SessionConflictError('room'));
    create.mockRejectedValueOnce(new SessionConflictError('coach'));
    create.mockRejectedValueOnce(new Error('offline'));
    const fixture = await createDialog();
    await fillIn(fixture);

    await submit(fixture);
    expect(alerts(fixture)).toEqual(['La salle est déjà occupée sur ce créneau.']);
    await submit(fixture);
    expect(alerts(fixture)).toEqual(['Le coach a déjà une séance sur ce créneau.']);
    await submit(fixture);
    expect(alerts(fixture)).toEqual(["L'enregistrement a échoué."]);
  });
});
