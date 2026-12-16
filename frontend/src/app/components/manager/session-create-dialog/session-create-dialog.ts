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
import { form, FormField, required, submit, validate } from '@angular/forms/signals';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { addMinutes, format, isValid, startOfDay } from 'date-fns';
import { CLOSING_MINUTES, OPENING_MINUTES, SessionInput } from '../../../models/session.models';
import {
  SessionConflictError,
  SessionService,
} from '../../../services/data/session/session.service';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';
import { wholeNumber } from '../../../shared/ui/form-validators';
import { ToastService } from '../../../shared/ui/toast/toast.service';

/** Until a course is chosen, the end time follows this duration. */
const DEFAULT_DURATION_MINUTES = 60;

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

/** Plan a new session in a modal dialog, from `start` (and `end` when a range was selected). */
@Component({
  selector: 'app-session-create-dialog',
  imports: [FormField, FORM_CONTROLS, HlmInput, HlmLabel],
  templateUrl: './session-create-dialog.html',
})
export class SessionCreateDialog {
  readonly start = input.required<Date>();
  /** End of the selected range; without it, the end follows the duration of the course. */
  readonly end = input<Date>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly sessionService = inject(SessionService);
  private readonly toast = inject(ToastService);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly options = resource({ loader: () => this.sessionService.getFormOptions() });

  protected readonly optionsFailed = computed(() => this.options.error() !== undefined);
  protected readonly courses = computed(() => this.options.value()?.courses ?? []);
  protected readonly rooms = computed(() => this.options.value()?.rooms ?? []);
  protected readonly coaches = computed(() => this.options.value()?.coaches ?? []);
  /** Shown in the dialog: a toast would be inert behind the modal dialog. */
  protected readonly saveError = signal<string | null>(null);

  protected readonly model = linkedSignal<SessionForm>(() => {
    const start = this.start();
    return {
      courseId: '',
      roomId: '',
      coachId: '',
      date: format(start, 'yyyy-MM-dd'),
      startTime: format(start, 'HH:mm'),
      endTime: format(this.end() ?? addMinutes(start, DEFAULT_DURATION_MINUTES), 'HH:mm'),
      capacity: null,
    };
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
      return dateTime(valueOf(path.date), value()) < new Date()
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
   * Called when the course or the room changes: the end follows the duration of the course
   * (unless a range was selected) and the capacity is the smallest of the course and the room.
   */
  protected applyCourseDefaults(): void {
    const values = this.model();
    const course = this.courses().find(({ id }) => String(id) === values.courseId);
    if (!course) {
      return;
    }
    const room = this.rooms().find(({ id }) => String(id) === values.roomId);
    const start = dateTime(values.date, values.startTime);
    const endTime =
      this.end() || !isValid(start)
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
      const data: SessionInput = {
        courseId: Number(values.courseId),
        roomId: Number(values.roomId),
        professorId: Number(values.coachId),
        startDatetime: `${values.date}T${values.startTime}:00`,
        endDatetime: `${values.date}T${values.endTime}:00`,
        // The validators make the capacity required.
        capacity: values.capacity as number,
        cancelledAt: null,
      };
      try {
        await this.sessionService.create(data);
        const course = this.courses().find(({ id }) => id === data.courseId);
        this.toast.success(`La séance « ${course?.name} » a été planifiée.`);
        this.saved.emit();
        this.close();
      } catch (error) {
        this.saveError.set(conflictMessage(error));
      }
    });
  }
}

function conflictMessage(error: unknown): string {
  if (!(error instanceof SessionConflictError)) {
    return "L'enregistrement a échoué.";
  }
  return error.resource === 'room'
    ? 'La salle est déjà occupée sur ce créneau.'
    : 'Le coach a déjà une séance sur ce créneau.';
}
