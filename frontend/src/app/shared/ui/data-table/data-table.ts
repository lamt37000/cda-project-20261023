import { Component, computed, input, model, output } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideChevronLeft,
  lucideChevronRight,
  lucidePencil,
  lucideTrash2,
} from '@ng-icons/lucide';
import { RouterLink } from '@angular/router';
import { ColumnDef, FlexRender, injectTable, tableFeatures } from '@tanstack/angular-table';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmTableImports } from '@spartan-ng/helm/table';

const features = tableFeatures({});

export type DataTableTone = 'success' | 'warning' | 'danger';

export type DataTableColumnStyle = {
  width?: string;
  cellClass?: string;
  tone?: (value: string) => DataTableTone;
  /**
   * For a column whose value is a list of texts: shows each text as a badge,
   * with the Tailwind classes returned for it.
   */
  badgeClass?: (text: string) => string;
  /** Shows the value as a link to another page of the app (route and query parameters). */
  link?: (value: string) => DataTableLink;
};

export type DataTableLink = {
  path: string;
  queryParams?: Record<string, string>;
};

/**
 * An icon button shown on each row, before the edit and delete buttons.
 * The page that uses the table registers the icon with `provideIcons`.
 */
export type DataTableAction<T> = {
  icon: string;
  /** Accessible label of the button, e.g. `Salles de Rameur`. */
  label: (row: T) => string;
  run: (row: T) => void;
};

export type DataTableColumn<T extends object> = ColumnDef<typeof features, T> & {
  style?: DataTableColumnStyle;
};

/** Tailwind classes of a badge of each tone (also used for badges built by a page). */
export const TONE_CLASSES: Record<DataTableTone, string> = {
  success: 'bg-brand-lime-light text-success',
  warning: 'bg-warning-light text-warning',
  danger: 'bg-destructive-light text-destructive',
};

@Component({
  selector: 'app-data-table',
  imports: [FlexRender, HlmTableImports, NgIcon, HlmButton, RouterLink],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight, lucidePencil, lucideTrash2 })],
  templateUrl: './data-table.html',
})
export class DataTable<T extends object> {
  readonly caption = input.required<string>();
  readonly data = input.required<T[]>();
  readonly columns = input.required<DataTableColumn<T>[]>();
  readonly totalItems = input.required<number>();
  readonly pageSize = input(10);
  readonly page = model(1);
  readonly emptyMessage = input('Aucun résultat.');
  readonly editLabel = input<(row: T) => string>();
  readonly edit = output<T>();
  /** Accessible label of the delete button of a row. No delete button when not set. */
  readonly deleteLabel = input<(row: T) => string>();
  readonly delete = output<T>();
  /** Other buttons of each row. */
  readonly actions = input<DataTableAction<T>[]>([]);

  protected readonly table = injectTable(() => ({
    features,
    columns: this.columns(),
    data: this.data(),
  }));

  protected readonly hasActions = computed(
    () => !!this.editLabel() || !!this.deleteLabel() || this.actions().length > 0,
  );
  protected readonly columnCount = computed(
    () => this.columns().length + (this.hasActions() ? 1 : 0),
  );
  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.totalItems() / this.pageSize())),
  );
  protected readonly pages = computed(() =>
    Array.from({ length: this.pageCount() }, (_, index) => index + 1),
  );

  protected styleOf(columnId: string): DataTableColumnStyle | undefined {
    const column = this.columns().find(
      (c) => ('accessorKey' in c ? c.accessorKey : c.id) === columnId,
    );
    return column?.style;
  }

  protected toneClass(columnId: string, value: unknown): string | undefined {
    const tone = this.styleOf(columnId)?.tone;
    return tone ? TONE_CLASSES[tone(String(value))] : undefined;
  }

  /** The link of a `link` column, or undefined for the other columns. */
  protected linkOf(columnId: string, value: unknown): DataTableLink | undefined {
    return this.styleOf(columnId)?.link?.(String(value));
  }

  /** The badges of a `badgeClass` column, or undefined for the other columns. */
  protected badgesOf(
    columnId: string,
    value: unknown,
  ): { text: string; class: string }[] | undefined {
    const badgeClass = this.styleOf(columnId)?.badgeClass;
    if (!badgeClass || !Array.isArray(value)) {
      return undefined;
    }
    return value.map((text) => ({ text: String(text), class: badgeClass(String(text)) }));
  }
}
