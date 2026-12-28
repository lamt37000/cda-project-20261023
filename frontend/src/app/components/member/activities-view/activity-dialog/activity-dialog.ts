import { DatePipe, formatDate } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  LOCALE_ID,
  output,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, required, submit, validate } from '@angular/forms/signals';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { Auth } from '../../../../services/auth/auth';
import { ActivityService } from '../../../../services/data/activity/activity.service';
import { FORM_CONTROLS } from '../../../../shared/ui/form-controls';
import { optionalWholeNumber, wholeNumber } from '../../../../shared/ui/form-validators';
import { ToastService } from '../../../../shared/ui/toast/toast.service';

@Component({
  selector: 'app-activity-dialog',
  imports: [DatePipe, FormField, FORM_CONTROLS, HlmInput, HlmLabel],
  templateUrl: './activity-dialog.html',
})
export class ActivityDialog {
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly activityService = inject(ActivityService);
  private readonly auth = inject(Auth);
  private readonly toast = inject(ToastService);
  private readonly today = formatDate(new Date(), 'yyyy-MM-dd', inject(LOCALE_ID));
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly error = signal('');
  protected readonly efforts = ['Très facile', 'Facile', 'Modéré', 'Difficile', 'Très difficile'];

  private readonly options = resource({
    params: () => this.auth.user()?.personId,
    loader: ({ params: personId }) => this.activityService.getFormOptions(personId),
  });
  protected readonly optionsFailed = computed(() => this.options.error() !== undefined);
  protected readonly sessions = computed(() =>
    this.options.hasValue() ? this.options.value().sessions : [],
  );
  protected readonly equipment = computed(() =>
    this.options.hasValue() ? this.options.value().equipment : [],
  );

  protected readonly model = signal({
    sessionId: '',
    date: this.today,
    durationMinutes: null as number | null,
    effort: '',
    equipmentId: '',
    heartRate: null as number | null,
    caloriesBurned: null as number | null,
  });
  protected readonly activityForm = form(this.model, (path) => {
    required(path.date, { message: 'La date est obligatoire.' });
    validate(path.date, ({ value }) =>
      value().slice(0, 10) > this.today
        ? { kind: 'future', message: 'La date ne peut pas être dans le futur.' }
        : undefined,
    );
    wholeNumber(path.durationMinutes, 1, 'La durée');
    required(path.effort, { message: 'Choisissez votre ressenti.' });
    optionalWholeNumber(path.heartRate, 'Fréquence cardiaque');
    optionalWholeNumber(path.caloriesBurned, 'Calories');
  });
  protected readonly numberFields = [
    {
      id: 'activity-duration',
      label: 'Durée (min)',
      required: true,
      field: this.activityForm.durationMinutes,
    },
    {
      id: 'activity-heart-rate',
      label: 'Fréquence cardiaque (bpm)',
      required: false,
      field: this.activityForm.heartRate,
    },
    {
      id: 'activity-calories',
      label: 'Calories (kcal)',
      required: false,
      field: this.activityForm.caloriesBurned,
    },
  ];

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected fillFromSession(): void {
    const id = Number(this.model().sessionId);
    const session = this.sessions().find((item) => item.id === id);
    this.model.update((model) => ({
      ...model,
      date: session?.start ?? this.today,
      durationMinutes: session?.durationMinutes ?? null,
    }));
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.error.set('');
    await submit(this.activityForm, async () => {
      const { sessionId, equipmentId, effort, durationMinutes, ...values } = this.model();
      const personId = this.auth.user()?.personId;
      if (!personId || !durationMinutes) {
        return;
      }
      try {
        await this.activityService.create({
          ...values,
          personId,
          durationMinutes,
          sessionId: sessionId ? Number(sessionId) : null,
          equipmentId: equipmentId ? Number(equipmentId) : null,
          effort: Number(effort),
        });
        this.toast.success('Votre activité a été enregistrée.');
        this.saved.emit();
        this.close();
      } catch {
        this.error.set("L'enregistrement de l'activité a échoué.");
      }
    });
  }
}
