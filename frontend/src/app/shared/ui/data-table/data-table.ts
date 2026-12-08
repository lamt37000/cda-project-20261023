import { Component, computed, input, output, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight, lucidePencil } from '@ng-icons/lucide';
import {
  ColumnDef,
  createPaginatedRowModel,
  FlexRender,
  injectTable,
  rowPaginationFeature,
  tableFeatures,
} from '@tanstack/angular-table';
import { HlmTableImports } from '@spartan-ng/helm/table';

const features = tableFeatures({
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

export type DataTableTone = 'success' | 'warning' | 'danger';

export type DataTableColumnStyle = {
  width?: string;
  cellClass?: string;
  tone?: (value: string) => DataTableTone;
};

export type DataTableColumn<T extends object> = ColumnDef<typeof features, T> & {
  style?: DataTableColumnStyle;
};

type PageItem = number | 'ellipsis';

const TONE_CLASSES: Record<DataTableTone, string> = {
  success: 'bg-brand-lime-light text-success',
  warning: 'bg-warning-light text-warning',
  danger: 'bg-destructive-light text-destructive',
};

const MAX_PAGE_BUTTONS = 7;

@Component({
  selector: 'app-data-table',
  imports: [FlexRender, HlmTableImports, NgIcon],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight, lucidePencil })],
  templateUrl: './data-table.html',
})
export class DataTable<T extends object> {
  readonly caption = input.required<string>();
  readonly data = input.required<T[]>();
  readonly columns = input.required<DataTableColumn<T>[]>();
  readonly pageSize = input(10);
  readonly emptyMessage = input('Aucun résultat.');
  /** Accessible name of the edit button of a row. The button column is shown only when set. */
  readonly editLabel = input<(row: T) => string>();
  readonly edit = output<T>();

  private readonly requestedPage = signal(1);

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.data().length / this.pageSize())),
  );
  protected readonly currentPage = computed(() => Math.min(this.requestedPage(), this.pageCount()));

  protected readonly table = injectTable(() => ({
    features,
    columns: this.columns(),
    data: this.data(),
    state: {
      pagination: { pageIndex: this.currentPage() - 1, pageSize: this.pageSize() },
    },
  }));

  protected readonly columnCount = computed(
    () => this.columns().length + (this.editLabel() ? 1 : 0),
  );

  private readonly styles = computed(() => {
    const byColumn = new Map<string, DataTableColumnStyle>();
    for (const column of this.columns()) {
      const id = 'accessorKey' in column ? String(column.accessorKey) : column.id;
      if (id && column.style) {
        byColumn.set(id, column.style);
      }
    }
    return byColumn;
  });

  protected readonly pages = computed<PageItem[]>(() => {
    const count = this.pageCount();
    const current = this.currentPage();
    if (count <= MAX_PAGE_BUTTONS) {
      return Array.from({ length: count }, (_, i) => i + 1);
    }
    const around = [current - 1, current, current + 1].filter((p) => p > 1 && p < count);
    const items: PageItem[] = [1];
    if (around[0] > 2) items.push('ellipsis');
    items.push(...around);
    if (around[around.length - 1] < count - 1) items.push('ellipsis');
    items.push(count);
    return items;
  });

  protected styleOf(columnId: string): DataTableColumnStyle | undefined {
    return this.styles().get(columnId);
  }

  protected toneClass(columnId: string, value: unknown): string | undefined {
    const tone = this.styleOf(columnId)?.tone;
    return tone ? TONE_CLASSES[tone(String(value))] : undefined;
  }

  protected goTo(page: number): void {
    this.requestedPage.set(Math.min(Math.max(1, page), this.pageCount()));
  }
}
