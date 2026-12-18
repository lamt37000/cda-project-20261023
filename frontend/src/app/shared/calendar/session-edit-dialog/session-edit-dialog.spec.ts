import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Session, SessionFormOptions } from '../../../models/session.models';
import {
  SessionConflictError,
  SessionService,
} from '../../../services/data/session/session.service';
import { ToastService } from '../../ui/toast/toast.service';
import { SessionEditDialog } from './session-edit-dialog';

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

/** A planned Yoga session on Friday 13 November 2026, 10:00-11:30: longer than the course. */
const SESSION: Session = {
  id: 7,
  courseId: 4,
  roomId: 3,
  professorId: 2,
  startDatetime: '2026-11-13T10:00:00',
  endDatetime: '2026-11-13T11:30:00',
  capacity: 10,
  cancelledAt: null,
  status: 'PLANNED',
};

describe('SessionEditDialog', () => {
  let create: Mock<SessionService['create']>;
  let update: Mock<SessionService['update']>;
  let getFormOptions: Mock<SessionService['getFormOptions']>;

  /** Plans a new session from START, or edits `session`. */
  async function createDialog(
    inputs: { end?: Date; session?: Session; fixedCoachId?: number } = {},
  ): Promise<ComponentFixture<SessionEditDialog>> {
    const service: SessionService = {
      getAll: vi.fn(),
      getById: vi.fn(),
      getFormOptions,
      create,
      update,
    };
    TestBed.configureTestingModule({
      imports: [SessionEditDialog],
      providers: [{ provide: SessionService, useValue: service }],
    });
    const fixture = TestBed.createComponent(SessionEditDialog);
    fixture.componentRef.setInput('fixedCoachId', inputs.fixedCoachId);
    if (inputs.session) {
      fixture.componentRef.setInput('session', inputs.session);
    } else {
      fixture.componentRef.setInput('start', START);
      fixture.componentRef.setInput('end', inputs.end);
    }
    await fixture.whenStable();
    return fixture;
  }

  function field(fixture: ComponentFixture<SessionEditDialog>, id: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
  }

  async function choose(
    fixture: ComponentFixture<SessionEditDialog>,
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
    fixture: ComponentFixture<SessionEditDialog>,
    id: string,
    value: string,
  ): Promise<void> {
    const input = field(fixture, id);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  async function fillIn(fixture: ComponentFixture<SessionEditDialog>): Promise<void> {
    await choose(fixture, 'session-course', '4');
    await choose(fixture, 'session-room', '1');
    await choose(fixture, 'session-coach', '2');
  }

  async function submit(fixture: ComponentFixture<SessionEditDialog>): Promise<void> {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  const alerts = (fixture: ComponentFixture<SessionEditDialog>): string[] =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('[role="alert"]')).map((alert) =>
      alert.textContent.trim(),
    );

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 11, 10) });
    create = vi.fn(async (data) => ({ id: 99, ...data, status: 'PLANNED' }) as Session);
    update = vi.fn(async (id, changes) => ({ ...SESSION, ...changes, id }) as Session);
    getFormOptions = vi.fn(async () => OPTIONS);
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
    const fixture = await createDialog({ end: new Date(2026, 10, 12, 19, 30) });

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

  it('tells when the choices cannot be loaded, and offers none', async () => {
    getFormOptions.mockRejectedValueOnce(new Error('offline'));
    const fixture = await createDialog();

    expect(alerts(fixture)).toEqual(['Impossible de charger les cours, les salles et les coachs.']);
    const options = (id: string): string[] =>
      Array.from<HTMLOptionElement>(field(fixture, id).querySelectorAll('option')).map((option) =>
        option.textContent.trim(),
      );
    expect(options('session-course')).toEqual(['Choisir un cours']);
    expect(options('session-room')).toEqual(['Choisir une salle']);
    expect(options('session-coach')).toEqual(['Choisir un coach']);
  });

  describe('editing a session', () => {
    it('opens filled with the session, and lists its choices even when inactive', async () => {
      const fixture = await createDialog({ session: SESSION });

      expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Modifier la séance');
      expect(getFormOptions).toHaveBeenCalledWith(SESSION);
      expect(field(fixture, 'session-course').value).toBe('4');
      expect(field(fixture, 'session-room').value).toBe('3');
      expect(field(fixture, 'session-coach').value).toBe('2');
      expect(field(fixture, 'session-date').value).toBe('2026-11-13');
      expect(field(fixture, 'session-start').value).toBe('10:00');
      expect(field(fixture, 'session-end').value).toBe('11:30');
      expect(field(fixture, 'session-capacity').value).toBe('10');
    });

    it('saves the changes, without touching the cancellation, and closes', async () => {
      const fixture = await createDialog({ session: SESSION });
      const saved = vi.fn();
      fixture.componentInstance.saved.subscribe(saved);

      await choose(fixture, 'session-room', '1');
      // A new room keeps the duration of the session
      expect(field(fixture, 'session-end').value).toBe('11:30');
      await type(fixture, 'session-start', '14:00');
      await type(fixture, 'session-end', '15:00');
      await submit(fixture);

      expect(create).not.toHaveBeenCalled();
      expect(update).toHaveBeenCalledWith(7, {
        courseId: 4,
        roomId: 1,
        professorId: 2,
        startDatetime: '2026-11-13T14:00:00',
        endDatetime: '2026-11-13T15:00:00',
        // Salle 1 holds 12 people: the capacity follows the course and the room
        capacity: 12,
      });
      expect(saved).toHaveBeenCalled();
      expect(
        TestBed.inject(ToastService)
          .toasts()
          .map((toast) => toast.message),
      ).toEqual(['La séance « Yoga » a été modifiée.']);
    });

    it('edits an ongoing session as long as its start does not change', async () => {
      // Started at 9:30, "now" is 10:00
      const ongoing = {
        ...SESSION,
        startDatetime: '2026-11-11T09:30:00',
        endDatetime: '2026-11-11T10:30:00',
      };
      const fixture = await createDialog({ session: ongoing });

      await type(fixture, 'session-capacity', '8');
      await submit(fixture);
      expect(update).toHaveBeenCalledWith(7, expect.objectContaining({ capacity: 8 }));

      await type(fixture, 'session-start', '09:45');
      expect(alerts(fixture)).toEqual(['La séance ne peut pas commencer dans le passé.']);
    });

    it('explains that the new time of the room or the coach is taken', async () => {
      update.mockRejectedValueOnce(new SessionConflictError('coach'));
      const fixture = await createDialog({ session: SESSION });

      await submit(fixture);

      expect(alerts(fixture)).toEqual(['Le coach a déjà une séance sur ce créneau.']);
    });
  });

  describe('cancelling and restoring a session', () => {
    /** SESSION, cancelled on Tuesday 10 November 2026 at 8:00. */
    const CANCELLED: Session = {
      ...SESSION,
      cancelledAt: '2026-11-10T08:00:00',
      status: 'CANCELLED',
    };

    const buttonLabels = (fixture: ComponentFixture<SessionEditDialog>): string[] =>
      Array.from<HTMLButtonElement>(fixture.nativeElement.querySelectorAll('button')).map(
        (button) => button.textContent.trim(),
      );

    async function clickButton(
      fixture: ComponentFixture<SessionEditDialog>,
      label: string,
    ): Promise<void> {
      const button = Array.from<HTMLButtonElement>(
        fixture.nativeElement.querySelectorAll('button'),
      ).find((candidate) => candidate.textContent.trim() === label);
      button?.click();
      await fixture.whenStable();
    }

    /** The text of the dialog, with its spaces collapsed. */
    const text = (fixture: ComponentFixture<SessionEditDialog>): string =>
      (fixture.nativeElement.textContent as string).replace(/\s+/g, ' ');

    const toasts = (): string[] =>
      TestBed.inject(ToastService)
        .toasts()
        .map((toast) => toast.message);

    it('offers no cancellation for a new session', async () => {
      const fixture = await createDialog();

      expect(buttonLabels(fixture)).toEqual(['Annuler', 'Planifier la séance']);
    });

    it('cancels the session now and closes', async () => {
      const fixture = await createDialog({ session: SESSION });
      const saved = vi.fn();
      fixture.componentInstance.saved.subscribe(saved);
      // « Fermer »: « Annuler » would read like cancelling the session
      expect(buttonLabels(fixture)).toEqual([
        'Fermer',
        'Enregistrer la séance',
        'Annuler la séance',
      ]);

      await clickButton(fixture, 'Annuler la séance');

      expect(update).toHaveBeenCalledExactlyOnceWith(7, { cancelledAt: '2026-11-11T10:00:00' });
      expect(saved).toHaveBeenCalled();
      expect(toasts()).toEqual(['La séance « Yoga » a été annulée.']);
    });

    it('edits a cancelled session, which stays cancelled', async () => {
      const fixture = await createDialog({ session: CANCELLED });

      expect(text(fixture)).toContain(
        'Séance annulée le 10 novembre 2026 à 08:00. Vous pouvez la modifier ou la rétablir.',
      );
      await type(fixture, 'session-capacity', '8');
      await submit(fixture);

      expect(update).toHaveBeenCalledWith(7, expect.not.objectContaining({ cancelledAt: null }));
      expect(update).toHaveBeenCalledWith(7, expect.objectContaining({ capacity: 8 }));
    });

    it('restores a cancelled session', async () => {
      const fixture = await createDialog({ session: CANCELLED });
      const saved = vi.fn();
      fixture.componentInstance.saved.subscribe(saved);

      await clickButton(fixture, 'Rétablir la séance');

      expect(update).toHaveBeenCalledExactlyOnceWith(7, { cancelledAt: null });
      expect(saved).toHaveBeenCalled();
      expect(toasts()).toEqual(['La séance « Yoga » a été rétablie.']);
    });

    it('explains that the room or the coach was taken meanwhile', async () => {
      update.mockRejectedValueOnce(new SessionConflictError('room'));
      const fixture = await createDialog({ session: CANCELLED });
      const saved = vi.fn();
      fixture.componentInstance.saved.subscribe(saved);

      await clickButton(fixture, 'Rétablir la séance');

      expect(alerts(fixture)).toEqual(['La salle est déjà occupée sur ce créneau.']);
      expect(saved).not.toHaveBeenCalled();
    });

    it('cannot restore a cancelled session that has started', async () => {
      const fixture = await createDialog({
        session: { ...CANCELLED, startDatetime: '2026-11-11T09:30:00' },
      });

      expect(text(fixture)).toContain('Elle a commencé : elle ne peut plus être rétablie.');
      expect(buttonLabels(fixture)).toEqual(['Fermer', 'Enregistrer la séance']);
    });
  });

  describe('with a fixed coach', () => {
    const COACH_ID = 6;

    it('hides the coach field', async () => {
      const fixture = await createDialog({ fixedCoachId: COACH_ID });

      expect(field(fixture, 'session-coach')).toBeNull();
    });

    it('plans the session with the fixed coach, without asking for one', async () => {
      const fixture = await createDialog({ fixedCoachId: COACH_ID });

      await choose(fixture, 'session-course', '4');
      await choose(fixture, 'session-room', '1');
      await submit(fixture);

      expect(create).toHaveBeenCalledWith(expect.objectContaining({ professorId: COACH_ID }));
      expect(alerts(fixture)).toEqual([]);
    });

    it('always saves an edited session with the fixed coach', async () => {
      const fixture = await createDialog({ session: SESSION, fixedCoachId: COACH_ID });

      await submit(fixture);

      expect(update).toHaveBeenCalledWith(
        SESSION.id,
        expect.objectContaining({ professorId: COACH_ID }),
      );
    });
  });
});
