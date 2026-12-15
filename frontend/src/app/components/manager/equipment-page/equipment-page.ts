import { Component, computed, effect, inject, resource, signal } from '@angular/core';
import { debounce, form, FormField } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideList, lucideSearch } from '@ng-icons/lucide';
import {
  Equipment,
  EquipmentListItem,
  EQUIPMENT_TYPE_LABELS,
} from '../../../models/equipment.models';
import {
  EquipmentInUseError,
  EquipmentService,
} from '../../../services/data/equipment/equipment.service';
import { SaveButton } from '../../../shared/ui/button/save-button/save-button';
import {
  DataTable,
  DataTableAction,
  DataTableColumn,
} from '../../../shared/ui/data-table/data-table';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { EquipmentEditDialog } from '../equipment-edit-dialog/equipment-edit-dialog';
import { statusBadgeClass, statusBadges } from '../equipment-status-badges';

/** One line of the table: the codes are replaced by their French labels. */
type EquipmentRow = {
  id: number;
  code: string;
  name: string;
  type: string;
  /** One badge per state that has units, e.g. `['3 Bon', '1 Hors service']`. */
  states: string[];
  quantity: number;
};

function toRow(item: EquipmentListItem): EquipmentRow {
  return {
    id: item.id,
    code: item.code,
    name: item.name,
    type: EQUIPMENT_TYPE_LABELS[item.type],
    states: statusBadges(item.statusCounts),
    quantity: item.quantity,
  };
}

/**
 * Page « Matériel »: list, search, create, edit and delete the equipment of the gym.
 * The units of an equipment are managed on its own page (`/resources/:id`).
 */
@Component({
  imports: [DataTable, EquipmentEditDialog, FormField, NgIcon, SaveButton],
  // lucideList: icon of the « Exemplaires » button of each row.
  providers: [provideIcons({ lucideList, lucideSearch })],
  selector: 'app-equipment-page',
  templateUrl: './equipment-page.html',
})
export class EquipmentPage {
  private readonly equipmentService = inject(EquipmentService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  protected readonly pageSize = 10;
  protected readonly page = signal(1);

  // Search field. The search waits 300 ms after the last key.
  protected readonly filterModel = signal({ query: '' });
  protected readonly filters = form(this.filterModel, (path) => {
    debounce(path.query, 300);
  });

  // Loads the equipment again each time the search or the page change.
  private readonly equipment = resource({
    params: () => ({ query: this.filterModel().query, page: this.page() }),
    loader: ({ params }) => this.equipmentService.search({ ...params, pageSize: this.pageSize }),
  });

  private readonly items = computed(() =>
    this.equipment.hasValue() ? this.equipment.value().items : [],
  );
  protected readonly total = computed(() =>
    this.equipment.hasValue() ? this.equipment.value().total : 0,
  );
  protected readonly rows = computed(() => this.items().map(toRow));
  protected readonly loadFailed = computed(() => this.equipment.error() !== undefined);
  protected readonly emptyMessage = computed(() =>
    this.equipment.isLoading() ? 'Chargement...' : 'Aucun matériel trouvé.',
  );

  protected readonly creating = signal(false);
  protected readonly editing = signal<Equipment | undefined>(undefined);
  protected readonly editLabel = (row: EquipmentRow) => `Modifier ${row.name}`;
  protected readonly deleteLabel = (row: EquipmentRow) => `Supprimer ${row.name}`;
  protected readonly actions: DataTableAction<EquipmentRow>[] = [
    {
      icon: 'lucideList',
      label: (row) => `Exemplaires de ${row.name}`,
      run: (row) => this.openUnits(row),
    },
  ];

  protected readonly columns: DataTableColumn<EquipmentRow>[] = [
    { accessorKey: 'code', header: 'Code - Matériel', style: { width: '150px' } },
    {
      accessorKey: 'name',
      header: 'Libellé',
      style: { width: '200px', cellClass: 'font-semibold' },
    },
    { accessorKey: 'type', header: 'Type', style: { width: '120px' } },
    {
      accessorKey: 'states',
      header: 'État',
      style: { width: '260px', badgeClass: statusBadgeClass },
    },
    { accessorKey: 'quantity', header: 'Quantité' },
  ];

  constructor() {
    // Back to the first page when the search changes.
    effect(() => {
      this.filterModel();
      this.page.set(1);
    });
  }

  /**
   * Opens the page of the units. When the search found the equipment by the serial number of a unit
   * (and not by its code, name or reference), the page shows only the matching units.
   */
  private openUnits(row: EquipmentRow): void {
    const query = this.filterModel().query.trim();
    const equipment = this.items().find((item) => item.id === row.id);
    const foundBySerial =
      query !== '' &&
      equipment !== undefined &&
      ![equipment.code, equipment.name, equipment.reference].some((text) =>
        text.toLowerCase().includes(query.toLowerCase()),
      );
    this.router.navigate(['/resources', row.id], {
      queryParams: foundBySerial ? { serial: query } : {},
    });
  }

  protected edit(row: EquipmentRow): void {
    this.editing.set(this.items().find((equipment) => equipment.id === row.id));
  }

  protected async remove(row: EquipmentRow): Promise<void> {
    if (!confirm(`Supprimer le matériel « ${row.name} » ?`)) {
      return;
    }
    try {
      await this.equipmentService.delete(row.id);
      this.toast.success(`Le matériel « ${row.name} » a été supprimé.`);
      if (this.items().length === 1 && this.page() > 1) {
        // The page is now empty: show the previous one.
        this.page.update((page) => page - 1);
      } else {
        this.equipment.reload();
      }
    } catch (error) {
      this.toast.error(
        error instanceof EquipmentInUseError
          ? `Le matériel « ${row.name} » a des exemplaires, des objectifs ou des activités : il ne peut pas être supprimé.`
          : 'La suppression a échoué.',
      );
    }
  }

  protected closeDialog(): void {
    this.creating.set(false);
    this.editing.set(undefined);
  }

  protected onSaved(): void {
    this.equipment.reload();
  }
}
