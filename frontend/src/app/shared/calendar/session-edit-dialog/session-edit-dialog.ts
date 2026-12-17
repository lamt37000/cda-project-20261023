import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { form, FormField, required, submit, validate } from '@angular/forms/signals';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { addMinutes, format, isValid, startOfDay } from 'date-fns';
import {
  CLOSING_MINUTES,
  OPENING_MINUTES,
  Session,
  SessionFormOptions,
  SessionInput,
} from '../../../models/session.models';
import {
  SessionConflictError,
  SessionService,
} from '../../../services/data/session/session.service';
import { FORM_CONTROLS } from '../../ui/form-controls';
import { wholeNumber } from '../../ui/form-validators';
import { ToastService } from '../../ui/toast/toast.service';

/** Until a course is chosen, the end time follows this duration. */
const DEFAULT_DURATION_MINUTES = 60;

/** Choices while they are loading, or when they failed to load. */
const NO_OPTIONS: SessionFormOptions = { courses: [], rooms: [], coaches: [] };

/** Values of the form. Select values are ids as strings, `''` while nothing is chosen. */
type SessionForm = {
  courseId: string;
  roomId: string;
  coachId: string;
  /** `yyyy-MM-dd`, as `<input type="date">` gives it. */
  date: string;
  /** `HH:mm`, as `<input type="time">` gives it. */
  startTime: string;
  endTime: string;
  capacity: number | null;
};

/** `HH:mm` of a time of day given in minutes since midnight. */
const timeOfDay = (minutes: number): string => format(addMinutes(startOfDay(0), minutes), 'HH:mm');

const OPENING_TIME = timeOfDay(OPENING_MINUTES);
const CLOSING_TIME = timeOfDay(CLOSING_MINUTES);

/** Local datetime of the form fields; invalid while one of them is empty. */
const dateTime = (date: string, time: string): Date => new Date(`${date}T${time}`);

/**
 * Plan a new session (from `start`, and `end` when a range was selected) or edit a `session`,
 * in a modal dialog.
 */
@Component({
  selector: 'app-session-edit-dialog',
  imports: [DatePipe, FormField, FORM_CONTROLS, HlmInput, HlmLabel],
  templateUrl: './session-edit-dialog.html',
})
export class SessionEditDialog {
  /** The session to edit; without it, a new session is planned from `start`. */
  readonly session = input<Session>();
  /** Start of a new session. */
  readonly start = input<Date>();
  /** End of the selected range; without it, the end follows the duration of the course. */
  readonly end = input<Date>();
  /**
   * PERSONS id of the coach of the session, when it cannot be chosen (a coach plans or edits
   * their own sessions): the coach field is hidden, and the session is always saved with it.
   */
  readonly fixedCoachId = input<number>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  // The choices of the edited session are listed even when they became inactive.
  private readonly options = resource({
    // An object: `undefined` params (a new session) would not load anything.
    params: () => ({ session: this.session() }),
    loader: ({ params }) => this.sessionService.getFormOptions(params.session),
  });

  protected readonly optionsFailed = computed(() => this.options.error() !== undefined);
  /** `value()` throws once the loading failed: no choices until they are loaded. */
  private readonly loadedOptions = computed(() =>
    this.options.hasValue() ? this.options.value() : NO_OPTIONS,
  );
  protected readonly courses = computed(() => this.loadedOptions().courses);
  protected readonly rooms = computed(() => this.loadedOptions().rooms);
  protected readonly coaches = computed(() => this.loadedOptions().coaches);
  /** Shown in the dialog: a toast would be inert behind the modal dialog. */
  protected readonly saveError = signal<string | null>(null);
  protected readonly isEdit = computed(() => this.session() !== undefined);
  /** When the edited session was cancelled, `null` while it is not (or for a new session). */
  protected readonly cancelledAt = computed(() => this.session()?.cancelledAt ?? null);
  /** A cancelled session can be restored until it starts. */
  protected readonly canRestore = computed(() => {
    const session = this.session();
    return !!session?.cancelledAt && new Date(session.startDatetime) > new Date();
  });
  /** While the session is being cancelled or restored. */
  protected readonly statusChanging = signal(false);

  protected readonly model = linkedSignal<SessionForm>(() => {
    const session = this.session();
    const values = session
      ? fromSession(session)
      : newSession(this.start() ?? new Date(), this.end());
    const coachId = this.fixedCoachId();
    return coachId === undefined ? values : { ...values, coachId: String(coachId) };
  });

  protected readonly sessionForm = form(this.model, (path) => {
    required(path.courseId, { message: 'Le cours est obligatoire.' });
    required(path.roomId, { message: 'La salle est obligatoire.' });
    required(path.coachId, { message: 'Le coach est obligatoire.' });
    required(path.date, { message: 'La date est obligatoire.' });
    required(path.startTime, { message: "L'heure de début est obligatoire." });
    required(path.endTime, { message: "L'heure de fin est obligatoire." });
    validate(path.startTime, ({ value, valueOf }) => {
      if (value() === '') {
        return undefined;
      }
      if (value() < OPENING_TIME) {
        return { kind: 'opening', message: `La séance commence à ${OPENING_TIME} au plus tôt.` };
      }
      // An ongoing session can still be edited, as long as its start does not change.
      const start = `${valueOf(path.date)}T${value()}:00`;
      if (start === this.session()?.startDatetime) {
        return undefined;
      }
      return new Date(start) < new Date()
        ? { kind: 'past', message: 'La séance ne peut pas commencer dans le passé.' }
        : undefined;
    });
    validate(path.endTime, ({ value, valueOf }) => {
      if (value() === '') {
        return undefined;
      }
      if (value() <= valueOf(path.startTime)) {
        return { kind: 'order', message: "L'heure de fin doit être après l'heure de début." };
      }
      return value() > CLOSING_TIME
        ? { kind: 'closing', message: `La séance se termine à ${CLOSING_TIME} au plus tard.` }
        : undefined;
    });
    wholeNumber(path.capacity, 1, 'La capacité');
    validate(path.capacity, ({ value, valueOf }) => {
      const room = this.rooms().find(({ id }) => String(id) === valueOf(path.roomId));
      const capacity = value();
      return room && capacity !== null && capacity > room.capacity
        ? {
            kind: 'roomCapacity',
            message: `La salle accueille ${room.capacity} personnes au maximum.`,
          }
        : undefined;
    });
  });

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  /**
   * Called when the course or the room changes: the capacity becomes the smallest of the course
   * and the room. When the course changes, the end also follows its duration, unless a range
   * was selected.
   */
  protected applyCourseDefaults(courseChanged: boolean): void {
    const values = this.model();
    const course = this.courses().find(({ id }) => String(id) === values.courseId);
    if (!course) {
      return;
    }
    const room = this.rooms().find(({ id }) => String(id) === values.roomId);
    const start = dateTime(values.date, values.startTime);
    const endTime =
      !courseChanged || this.end() || !isValid(start)
        ? values.endTime
        : format(addMinutes(start, course.durationMinutes), 'HH:mm');
    this.model.set({
      ...values,
      endTime,
      capacity: Math.min(course.maxCapacity, room?.capacity ?? course.maxCapacity),
    });
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    await submit(this.sessionForm, async () => {
      const values = this.model();
      const data: Omit<SessionInput, 'cancelledAt'> = {
        courseId: Number(values.courseId),
        roomId: Number(values.roomId),
        professorId: this.fixedCoachId() ?? Number(values.coachId),
        startDatetime: `${values.date}T${values.startTime}:00`,
        endDatetime: `${values.date}T${values.endTime}:00`,
        // The validators make the capacity required.
        capacity: values.capacity as number,
      };
      const session = this.session();
      const course = this.courses().find(({ id }) => id === data.courseId);
      try {
        if (session) {
          await this.sessionService.update(session.id, data);
          this.toast.success(`La séance « ${course?.name} » a été modifiée.`);
        } else {
          await this.sessionService.create({ ...data, cancelledAt: null });
          this.toast.success(`La séance « ${course?.name} » a été planifiée.`);
        }
        this.saved.emit();
        this.close();
      } catch (error) {
        this.saveError.set(conflictMessage(error));
      }
    });
  }

  /** Cancels the saved session at once: changes not saved in the form are left out. */
  protected cancelSession(): Promise<void> {
    return this.changeCancellation(format(new Date(), "yyyy-MM-dd'T'HH:mm:ss"), 'annulée');
  }

  /** Restores the saved session, if its room and its coach are still free. */
  protected restoreSession(): Promise<void> {
    return this.changeCancellation(null, 'rétablie');
  }

  private async changeCancellation(cancelledAt: string | null, done: string): Promise<void> {
    const session = this.session();
    if (!session) {
      return;
    }
    this.saveError.set(null);
    this.statusChanging.set(true);
    try {
      await this.sessionService.update(session.id, { cancelledAt });
      const course = this.courses().find(({ id }) => id === session.courseId);
      this.toast.success(`La séance « ${course?.name} » a été ${done}.`);
      this.saved.emit();
      this.close();
    } catch (error) {
      this.saveError.set(conflictMessage(error));
    } finally {
      this.statusChanging.set(false);
    }
  }
}

/** Form values of an existing session. */
function fromSession(session: Session): SessionForm {
  const start = new Date(session.startDatetime);
  return {
    courseId: String(session.courseId),
    roomId: String(session.roomId),
    coachId: String(session.professorId),
    date: format(start, 'yyyy-MM-dd'),
    startTime: format(start, 'HH:mm'),
    endTime: format(new Date(session.endDatetime), 'HH:mm'),
    capacity: session.capacity,
  };
}

/** Form values of a new session: nothing chosen yet. */
function newSession(start: Date, end: Date | undefined): SessionForm {
  return {
    courseId: '',
    roomId: '',
    coachId: '',
    date: format(start, 'yyyy-MM-dd'),
    startTime: format(start, 'HH:mm'),
    endTime: format(end ?? addMinutes(start, DEFAULT_DURATION_MINUTES), 'HH:mm'),
    capacity: null,
  };
}

function conflictMessage(error: unknown): string {
  if (!(error instanceof SessionConflictError)) {
    return "L'enregistrement a échoué.";
  }
  return error.resource === 'room'
    ? 'La salle est déjà occupée sur ce créneau.'
    : 'Le coach a déjà une séance sur ce créneau.';
}
