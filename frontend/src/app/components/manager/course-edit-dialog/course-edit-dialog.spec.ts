import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Course } from '../../../models/course.models';
import {
  CourseService,
  DuplicateCourseCodeError,
} from '../../../services/data/course/course.service';
import { MultiSelect } from '../../../shared/ui/multi-select/multi-select';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { CourseEditDialog } from './course-edit-dialog';

const COURSE: Course = {
  id: 4,
  code: 'YOGA',
  name: 'Yoga',
  description: 'Souplesse et respiration.',
  maxCapacity: 12,
  durationMinutes: 60,
  tags: ['Relaxation'],
  isActive: true,
};

describe('CourseEditDialog', () => {
  let create: Mock<CourseService['create']>;
  let update: Mock<CourseService['update']>;

  async function createDialog(
    course: Course | null = COURSE,
  ): Promise<ComponentFixture<CourseEditDialog>> {
    const service: CourseService = {
      search: vi.fn(),
      getById: vi.fn(),
      create,
      update,
      delete: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [CourseEditDialog],
      providers: [{ provide: CourseService, useValue: service }],
    });
    const fixture = TestBed.createComponent(CourseEditDialog);
    fixture.componentRef.setInput('course', course ?? undefined);
    await fixture.whenStable();
    return fixture;
  }

  function field(fixture: ComponentFixture<CourseEditDialog>, id: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
  }

  /** The "Style" field, where the types of the course are chosen. */
  function typeSelector(fixture: ComponentFixture<CourseEditDialog>): MultiSelect {
    return fixture.debugElement.query(By.directive(MultiSelect)).componentInstance;
  }

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submit(fixture: ComponentFixture<CourseEditDialog>): Promise<void> {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  /** Messages shown in the toasts. */
  function toastMessages(): string[] {
    return TestBed.inject(ToastService)
      .toasts()
      .map((toast) => toast.message);
  }

  beforeEach(() => {
    create = vi.fn<CourseService['create']>(async (data) => ({ ...data, id: 99 }));
    update = vi.fn<CourseService['update']>(async (id, changes) => ({
      ...COURSE,
      ...changes,
      id,
    }));
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.dispatchEvent(new Event('close'));
    });
  });

  it('opens as a modal pre-filled with the course', async () => {
    const fixture = await createDialog();

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Modifier le cours');
    expect(field(fixture, 'course-code').value).toBe('YOGA');
    expect(field(fixture, 'course-name').value).toBe('Yoga');
    expect(field(fixture, 'course-description').value).toBe('Souplesse et respiration.');
    expect(field(fixture, 'course-capacity').value).toBe('12');
    expect(field(fixture, 'course-duration').value).toBe('60');
    expect(field(fixture, 'course-active').checked).toBe(true);
    expect(typeSelector(fixture).value()).toEqual(['Relaxation']);
  });

  it('saves the changes, tags included, then emits saved and closes', async () => {
    const fixture = await createDialog();
    const saved = vi.fn();
    const closed = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    fixture.componentInstance.closed.subscribe(closed);

    type(field(fixture, 'course-capacity'), '15');
    // Same as removing "Relaxation" and choosing "Cardio" in the list.
    typeSelector(fixture).value.set(['Cardio']);
    await submit(fixture);

    expect(update).toHaveBeenCalledWith(4, {
      code: 'YOGA',
      name: 'Yoga',
      description: 'Souplesse et respiration.',
      maxCapacity: 15,
      durationMinutes: 60,
      tags: ['Cardio'],
      isActive: true,
    });
    expect(saved).toHaveBeenCalled();
    expect(closed).toHaveBeenCalled();
    expect(toastMessages()).toEqual(['Le cours « Yoga » a été modifié.']);
  });

  it('creates a new course with trimmed texts', async () => {
    const fixture = await createDialog(null);

    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Nouveau cours');
    type(field(fixture, 'course-code'), '  BOXE ');
    type(field(fixture, 'course-name'), 'Boxe');
    type(field(fixture, 'course-capacity'), '10');
    type(field(fixture, 'course-duration'), '45');
    await submit(fixture);

    expect(create).toHaveBeenCalledWith({
      code: 'BOXE',
      name: 'Boxe',
      description: '',
      maxCapacity: 10,
      durationMinutes: 45,
      tags: [],
      isActive: true,
    });
    expect(toastMessages()).toEqual(['Le cours « Boxe » a été créé.']);
  });

  it('does not save an empty form and shows the errors', async () => {
    const fixture = await createDialog(null);

    await submit(fixture);

    expect(create).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#course-code-error')?.textContent).toContain(
      'Le code est obligatoire.',
    );
    expect(fixture.nativeElement.querySelector('#course-capacity-error')?.textContent).toContain(
      'La capacité est obligatoire.',
    );
  });

  it('refuses a duration that is not a whole number', async () => {
    const fixture = await createDialog();

    type(field(fixture, 'course-duration'), '30.5');
    await submit(fixture);

    expect(update).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#course-duration-error')?.textContent).toContain(
      'nombre entier',
    );
  });

  it('tells when the code is already used and stays open', async () => {
    update.mockRejectedValue(new DuplicateCourseCodeError('YOGA'));
    const fixture = await createDialog();
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    await submit(fixture);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'déjà utilisé',
    );
    expect(toastMessages()).toEqual([]);
    expect(closed).not.toHaveBeenCalled();
  });

  it('shows a generic error when saving fails', async () => {
    update.mockRejectedValue(new Error('boom'));
    const fixture = await createDialog();

    await submit(fixture);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('échoué');
  });
});
