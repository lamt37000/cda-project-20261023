import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Course, CourseSearch } from '../../../models/course.models';
import { CourseInUseError, CourseService } from '../../../services/data/course/course.service';
import { MultiSelect } from '../../../shared/ui/multi-select/multi-select';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { CoursesPage } from './courses-page';

const COURSES: Course[] = [
  {
    id: 2,
    code: 'CARDIO',
    name: 'Fitness Cardio',
    description: 'Endurance.',
    maxCapacity: 20,
    durationMinutes: 45,
    tags: ['Cardio'],
    isActive: true,
  },
  {
    id: 6,
    code: 'PILATES',
    name: 'Pilates',
    description: 'Gainage.',
    maxCapacity: 15,
    durationMinutes: 45,
    tags: ['Renfort', 'Relaxation'],
    isActive: false,
  },
];

function fakeService(): CourseService {
  return {
    search: vi.fn(async ({ page, pageSize }: CourseSearch) => ({
      items: COURSES.slice((page - 1) * pageSize, page * pageSize),
      total: COURSES.length,
    })),
    getById: vi.fn(async (id: number) => COURSES.find((c) => c.id === id)),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(async () => undefined),
  };
}

describe('CoursesPage', () => {
  let service: CourseService;

  async function createPage(): Promise<ComponentFixture<CoursesPage>> {
    service = fakeService();
    TestBed.configureTestingModule({
      imports: [CoursesPage],
      providers: [{ provide: CourseService, useValue: service }],
    });
    const fixture = TestBed.createComponent(CoursesPage);
    await fixture.whenStable();
    return fixture;
  }

  function rowTexts(fixture: ComponentFixture<CoursesPage>): string[] {
    return Array.from(fixture.nativeElement.querySelectorAll('tbody tr'), (row: Element) =>
      (row.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  function button(fixture: ComponentFixture<CoursesPage>, label: string): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
  }

  /** Messages shown in the toasts. */
  function toastMessages(): string[] {
    return TestBed.inject(ToastService)
      .toasts()
      .map((toast) => toast.message);
  }

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the courses with their types and status', async () => {
    const fixture = await createPage();

    const rows = rowTexts(fixture);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('Fitness Cardio');
    expect(rows[0]).toContain('Actif');
    expect(rows[1]).toContain('Pilates');
    expect(rows[1]).toContain('Inactif');
    const badges = fixture.nativeElement.querySelectorAll(
      'tbody tr:nth-child(2) td:nth-child(5) span span',
    );
    expect(Array.from(badges, (badge: Element) => badge.textContent?.trim())).toEqual([
      'Renfort',
      'Relaxation',
    ]);
    expect(service.search).toHaveBeenCalledWith({
      query: '',
      tags: [],
      page: 1,
      pageSize: 10,
    });
  });

  it('searches the courses of the selected types', async () => {
    const fixture = await createPage();
    const typeSelector = fixture.debugElement.query(By.directive(MultiSelect))
      .componentInstance as MultiSelect;

    // Same as choosing "Cardio" then "Yoga" in the list.
    typeSelector.value.set(['Cardio', 'Yoga']);
    await fixture.whenStable();

    expect(service.search).toHaveBeenLastCalledWith({
      query: '',
      tags: ['Cardio', 'Yoga'],
      page: 1,
      pageSize: 10,
    });
  });

  it('opens the creation dialog from "+ Nouveau cours"', async () => {
    const fixture = await createPage();

    const add = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((b) => b.textContent?.includes('+ Nouveau cours'));
    add?.click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('app-course-edit-dialog h2').textContent).toContain(
      'Nouveau cours',
    );
  });

  it('opens the edition dialog from the row edit button', async () => {
    const fixture = await createPage();

    button(fixture, 'Modifier Pilates').click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('app-course-edit-dialog h2').textContent).toContain(
      'Modifier le cours',
    );
  });

  it('deletes a course after confirmation and reloads the list', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );
    const fixture = await createPage();

    button(fixture, 'Supprimer Pilates').click();
    await fixture.whenStable();

    expect(service.delete).toHaveBeenCalledWith(6);
    expect(toastMessages()).toEqual(['Le cours « Pilates » a été supprimé.']);
    expect(service.search).toHaveBeenCalledTimes(2);
  });

  it('does not delete when the confirmation is refused', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => false),
    );
    const fixture = await createPage();

    button(fixture, 'Supprimer Pilates').click();
    await fixture.whenStable();

    expect(service.delete).not.toHaveBeenCalled();
  });

  it('explains why a course with sessions cannot be deleted', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );
    const fixture = await createPage();
    vi.mocked(service.delete).mockRejectedValue(new CourseInUseError(2));

    button(fixture, 'Supprimer Fitness Cardio').click();
    await fixture.whenStable();

    expect(toastMessages()[0]).toContain('désactivez-le');
  });

  it('reloads the list after a save and removes the dialog when it closes', async () => {
    const fixture = await createPage();
    fixture.componentInstance['creating'].set(true);
    await fixture.whenStable();
    const dialog = fixture.debugElement.query(
      (element) => element.name === 'app-course-edit-dialog',
    );

    dialog.triggerEventHandler('saved');
    await fixture.whenStable();
    expect(service.search).toHaveBeenCalledTimes(2);

    dialog.triggerEventHandler('closed');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-course-edit-dialog')).toBeNull();
  });
});
