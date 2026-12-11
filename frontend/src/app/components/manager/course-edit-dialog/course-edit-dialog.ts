import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, submit } from '@angular/forms/signals';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import {
  Course,
  COURSE_TAG_CLASSES,
  COURSE_TAGS,
  CourseInput,
  DEFAULT_TAG_CLASS,
} from '../../../models/course.models';
import {
  CourseService,
  DuplicateCourseCodeError,
} from '../../../services/data/course/course.service';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';
import { trimmedText, wholeNumber } from '../../../shared/ui/form-validators';
import { MultiSelect } from '../../../shared/ui/multi-select/multi-select';
import { ToastService } from '../../../shared/ui/toast/toast.service';

/** Values of the form. The numbers are `null` while their field is empty. */
type CourseForm = {
  code: string;
  name: string;
  description: string;
  maxCapacity: number | null;
  durationMinutes: number | null;
  tags: string[];
  isActive: boolean;
};

function toForm(course: Course | undefined): CourseForm {
  if (!course) {
    return {
      code: '',
      name: '',
      description: '',
      maxCapacity: null,
      durationMinutes: null,
      tags: [],
      isActive: true,
    };
  }
  const { code, name, description, maxCapacity, durationMinutes, tags, isActive } = course;
  return { code, name, description, maxCapacity, durationMinutes, tags: [...tags], isActive };
}

/** Create (no `course`) or edit a course in a modal dialog. */
@Component({
  selector: 'app-course-edit-dialog',
  imports: [FormField, FORM_CONTROLS, HlmInput, HlmLabel, MultiSelect],
  templateUrl: './course-edit-dialog.html',
})
export class CourseEditDialog {
  readonly course = input<Course>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly courseService = inject(CourseService);
  private readonly toast = inject(ToastService);

  /** Shown in the dialog: a toast would be inert behind the modal dialog. */
  protected readonly saveError = signal<string | null>(null);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly tags = COURSE_TAGS;

  protected readonly model = linkedSignal(() => toForm(this.course()));
  protected readonly courseForm = form(this.model, (path) => {
    trimmedText(path.code, 10, 'Le code');
    trimmedText(path.name, 50, 'Le nom');
    wholeNumber(path.maxCapacity, 1, 'La capacité');
    wholeNumber(path.durationMinutes, 1, 'La durée');
  });

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected readonly tagClass = (tag: string) => COURSE_TAG_CLASSES[tag] ?? DEFAULT_TAG_CLASS;

  /** Called by the type selector each time a type is added or removed. */
  protected setTags(tags: string[]): void {
    this.model.update((model) => ({ ...model, tags }));
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    await submit(this.courseForm, async () => {
      const values = this.model();
      const data: CourseInput = {
        code: values.code.trim(),
        name: values.name.trim(),
        description: values.description.trim(),
        // The validators make both numbers required.
        maxCapacity: values.maxCapacity as number,
        durationMinutes: values.durationMinutes as number,
        tags: values.tags,
        isActive: values.isActive,
      };
      const course = this.course();
      try {
        if (course) {
          await this.courseService.update(course.id, data);
          this.toast.success(`Le cours « ${data.name} » a été modifié.`);
        } else {
          await this.courseService.create(data);
          this.toast.success(`Le cours « ${data.name} » a été créé.`);
        }
        this.saved.emit();
        this.close();
      } catch (error) {
        this.saveError.set(
          error instanceof DuplicateCourseCodeError
            ? 'Ce code est déjà utilisé par un autre cours.'
            : "L'enregistrement a échoué.",
        );
      }
    });
  }
}
