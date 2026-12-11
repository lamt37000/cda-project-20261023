import { Component, computed, effect, inject, resource, signal } from '@angular/core';
import { debounce, form, FormField } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import {
  Course,
  COURSE_TAG_CLASSES,
  COURSE_TAGS,
  DEFAULT_TAG_CLASS,
} from '../../../models/course.models';
import { CourseInUseError, CourseService } from '../../../services/data/course/course.service';
import { SaveButton } from '../../../shared/ui/button/save-button/save-button';
import { DataTable, DataTableColumn } from '../../../shared/ui/data-table/data-table';
import { MultiSelect } from '../../../shared/ui/multi-select/multi-select';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { CourseEditDialog } from '../course-edit-dialog/course-edit-dialog';

/** One line of the table. */
type CourseRow = {
  id: number;
  name: string;
  description: string;
  maxCapacity: number;
  durationMinutes: number;
  tags: string[];
  status: string;
};

function toRow(course: Course): CourseRow {
  return {
    id: course.id,
    name: course.name,
    description: course.description,
    maxCapacity: course.maxCapacity,
    durationMinutes: course.durationMinutes,
    tags: course.tags,
    status: course.isActive ? 'Actif' : 'Inactif',
  };
}

@Component({
  imports: [DataTable, CourseEditDialog, FormField, NgIcon, SaveButton, MultiSelect],
  providers: [provideIcons({ lucideSearch })],
  selector: 'app-courses-page',
  templateUrl: './courses-page.html',
})
export class CoursesPage {
  private readonly courseService = inject(CourseService);
  private readonly toast = inject(ToastService);

  protected readonly tags = COURSE_TAGS;
  protected readonly pageSize = 10;
  protected readonly page = signal(1);

  // Search field. The search waits 300 ms after the last key.
  protected readonly filterModel = signal({ query: '' });
  protected readonly filters = form(this.filterModel, (path) => {
    debounce(path.query, 300);
  });
  // Types chosen in the type selector: a course must have at least one of them.
  protected readonly selectedTags = signal<string[]>([]);
  protected readonly tagClass = (tag: string) => COURSE_TAG_CLASSES[tag] ?? DEFAULT_TAG_CLASS;

  // Loads the courses again each time the filters or the page change.
  private readonly courses = resource({
    params: () => ({
      query: this.filterModel().query,
      tags: this.selectedTags(),
      page: this.page(),
    }),
    loader: ({ params }) =>
      this.courseService.search({
        query: params.query,
        tags: params.tags,
        page: params.page,
        pageSize: this.pageSize,
      }),
  });

  private readonly items = computed(() =>
    this.courses.hasValue() ? this.courses.value().items : [],
  );
  protected readonly total = computed(() =>
    this.courses.hasValue() ? this.courses.value().total : 0,
  );
  protected readonly rows = computed(() => this.items().map(toRow));
  protected readonly loadFailed = computed(() => this.courses.error() !== undefined);
  protected readonly emptyMessage = computed(() =>
    this.courses.isLoading() ? 'Chargement...' : 'Aucun cours trouvé.',
  );

  protected readonly creating = signal(false);
  protected readonly editing = signal<Course | undefined>(undefined);
  protected readonly editLabel = (row: CourseRow) => `Modifier ${row.name}`;
  protected readonly deleteLabel = (row: CourseRow) => `Supprimer ${row.name}`;

  protected readonly columns: DataTableColumn<CourseRow>[] = [
    { accessorKey: 'name', header: 'Nom', style: { width: '180px', cellClass: 'font-semibold' } },
    {
      accessorKey: 'description',
      header: 'Description',
      style: { width: '280px', cellClass: 'text-muted-foreground whitespace-normal' },
    },
    { accessorKey: 'maxCapacity', header: 'Capacité max.', style: { width: '130px' } },
    { accessorKey: 'durationMinutes', header: 'Durée (min)', style: { width: '110px' } },
    {
      accessorKey: 'tags',
      header: 'Types',
      style: {
        width: '190px',
        badgeClass: this.tagClass,
      },
    },
    {
      accessorKey: 'status',
      header: 'Statut',
      style: { tone: (status) => (status === 'Actif' ? 'success' : 'danger') },
    },
  ];

  constructor() {
    // Back to the first page when the filters change.
    effect(() => {
      this.filterModel();
      this.selectedTags();
      this.page.set(1);
    });
  }

  protected edit(row: CourseRow): void {
    this.editing.set(this.items().find((course) => course.id === row.id));
  }

  protected async remove(row: CourseRow): Promise<void> {
    if (!confirm(`Supprimer le cours « ${row.name} » ?`)) {
      return;
    }
    try {
      await this.courseService.delete(row.id);
      this.toast.success(`Le cours « ${row.name} » a été supprimé.`);
      if (this.items().length === 1 && this.page() > 1) {
        // The page is now empty: show the previous one.
        this.page.update((page) => page - 1);
      } else {
        this.courses.reload();
      }
    } catch (error) {
      this.toast.error(
        error instanceof CourseInUseError
          ? `Le cours « ${row.name} » a des séances : désactivez-le plutôt que de le supprimer.`
          : 'La suppression a échoué.',
      );
    }
  }

  protected closeDialog(): void {
    this.creating.set(false);
    this.editing.set(undefined);
  }

  protected onSaved(): void {
    this.courses.reload();
  }
}
