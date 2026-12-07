import { Component, computed, input, signal } from '@angular/core';
import {
  ColumnDef,
  createPaginatedRowModel,
  FlexRender,
  injectTable,
  rowPaginationFeature,
  tableFeatures,
} from '@tanstack/angular-table';
import { HlmNumberedPagination } from '@spartan-ng/helm/pagination';
import { HlmTableImports } from '@spartan-ng/helm/table';

const features = tableFeatures({
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

/** Column definition accepted by `app-data-table`. */
export type DataTableColumn<T extends object> = ColumnDef<typeof features, T>;


@Component({
  selector: 'app-data-table',
  imports: [FlexRender, HlmTableImports, HlmNumberedPagination],
  templateUrl: './data-table.html',
})
export class DataTable<T extends object> {
  /** Accessible name of the table, read by screen readers (not displayed). */
  readonly caption = input.required<string>();
  readonly data = input.required<T[]>();
  readonly columns = input.required<DataTableColumn<T>[]>();
  readonly pageSizes = input([10, 20, 50]);
  readonly emptyMessage = input('Aucun résultat.');

  protected readonly currentPage = signal(1);
  protected readonly itemsPerPage = signal(10);

  protected readonly table = injectTable(() => ({
    features,
    columns: this.columns(),
    data: this.data(),
    state: {
      pagination: { pageIndex: this.currentPage() - 1, pageSize: this.itemsPerPage() },
    },
  }));

  protected readonly totalItems = computed(() => this.data().length);
  protected readonly columnCount = computed(() => this.columns().length);
}
