import { formatDate } from '@angular/common';
import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  numberAttribute,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { lucideWrench } from '@ng-icons/lucide';
import {
  EquipmentUnit,
  EQUIPMENT_STATUS_LABELS,
  EQUIPMENT_TYPE_LABELS,
} from '../../../models/equipment.models';
import { EquipmentService } from '../../../services/data/equipment/equipment.service';
import {
  EquipmentUnitService,
  UnitInUseError,
} from '../../../services/data/equipment/equipment-unit.service';
import { SaveButton } from '../../../shared/ui/button/save-button/save-button';
import {
  DataTable,
  DataTableAction,
  DataTableColumn,
} from '../../../shared/ui/data-table/data-table';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { BackLink } from '../../Shared/back-link/back-link';
import { EquipmentMaintenanceDialog } from '../equipment-maintenance-dialog/equipment-maintenance-dialog';
import {
  countByStatus,
  statusBadgeClass,
  statusBadges,
  statusTone,
} from '../equipment-status-badges';
import { EquipmentUnitDialog } from '../equipment-unit-dialog/equipment-unit-dialog';

/** One line of the table of the units. */
type UnitRow = {
  id: number;
  serialNumber: string;
  status: string;
  room: string;
  purchaseDate: string;
};

/**
 * Page of one equipment (`/resources/:id`): its units (exemplaires) with their state and room.
 * Add, edit and delete units, and record their maintenance.
 */
@Component({
  imports: [
    BackLink,
    DataTable,
    EquipmentMaintenanceDialog,
    EquipmentUnitDialog,
    RouterLink,
    SaveButton,
  ],
  // lucideWrench: icon of the « Maintenance » button of each row.
  providers: [provideIcons({ lucideWrench })],
  selector: 'app-equipment-detail-page',
  templateUrl: './equipment-detail-page.html',
})
export class EquipmentDetailPage {
  /** Id of the equipment, from the URL (`withComponentInputBinding`). */
  readonly id = input.required({ transform: numberAttribute });
  /**
   * Serial number searched in the « Matériel » list (`?serial=BM300-1905-061`), or undefined.
   * When it is given, the table shows only the units whose serial number contains it.
   */
  readonly serial = input<string>();

  private readonly equipmentService = inject(EquipmentService);
  private readonly unitService = inject(EquipmentUnitService);
  private readonly toast = inject(ToastService);
  private readonly locale = inject(LOCALE_ID);

  protected readonly equipment = resource({
    params: () => this.id(),
    loader: ({ params: id }) => this.equipmentService.getById(id),
  });
  private readonly units = resource({
    params: () => this.id(),
    loader: ({ params: id }) => this.unitService.getUnits(id),
  });
  private readonly unitList = computed(() => (this.units.hasValue() ? this.units.value() : []));

  /** The units shown in the table: all of them, or those matching `serial`. */
  private readonly shownUnits = computed(() => {
    const serial = this.serial()?.trim().toLowerCase();
    return serial
      ? this.unitList().filter((unit) => unit.serialNumber.toLowerCase().includes(serial))
      : this.unitList();
  });

  /** « Force », the French label of the type. */
  protected readonly typeLabel = computed(() => {
    const equipment = this.equipment.value();
    return equipment ? EQUIPMENT_TYPE_LABELS[equipment.type] : '';
  });
  /** Badges such as « 3 Bon », « 1 Hors service », with their colour. */
  protected readonly badges = computed(() =>
    statusBadges(countByStatus(this.unitList())).map((text) => ({
      text,
      class: statusBadgeClass(text),
    })),
  );
  protected readonly loadFailed = computed(
    () => this.equipment.error() !== undefined || this.units.error() !== undefined,
  );
  protected readonly emptyMessage = computed(() => {
    if (this.units.isLoading()) {
      return 'Chargement...';
    }
    return this.serial()
      ? `Aucun exemplaire ne correspond à « ${this.serial()} ».`
      : 'Aucun exemplaire : ajoutez-en un.';
  });

  // All the units are loaded: the table shows them 10 at a time.
  protected readonly pageSize = 10;
  // Back to the first page when the searched serial number changes.
  protected readonly page = linkedSignal(() => {
    this.serial();
    return 1;
  });
  protected readonly total = computed(() => this.shownUnits().length);
  protected readonly pageRows = computed(() =>
    this.shownUnits()
      .slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize)
      .map((unit) => this.toRow(unit)),
  );

  protected readonly columns: DataTableColumn<UnitRow>[] = [
    {
      accessorKey: 'serialNumber',
      header: 'N° de série',
      style: { width: '160px', cellClass: 'font-semibold' },
    },
    { accessorKey: 'status', header: 'État', style: { width: '150px', tone: statusTone } },
    { accessorKey: 'room', header: 'Salle', style: { width: '200px' } },
    { accessorKey: 'purchaseDate', header: "Date d'achat" },
  ];

  // Dialogs: `adding` for new units, `editing` holds the unit to edit.
  protected readonly adding = signal(false);
  protected readonly editing = signal<EquipmentUnit | undefined>(undefined);
  // Id of the unit of the maintenance dialog. The unit is read from the list, so the dialog
  // sees its new state and room once the list is reloaded after a maintenance.
  protected readonly maintainingId = signal<number | undefined>(undefined);
  protected readonly maintaining = computed(() =>
    this.unitList().find((unit) => unit.id === this.maintainingId()),
  );

  protected readonly editLabel = (row: UnitRow) => `Modifier ${row.serialNumber}`;
  protected readonly deleteLabel = (row: UnitRow) => `Supprimer ${row.serialNumber}`;
  protected readonly actions: DataTableAction<UnitRow>[] = [
    {
      icon: 'lucideWrench',
      label: (row) => `Maintenance de ${row.serialNumber}`,
      run: (row) => this.maintainingId.set(row.id),
    },
  ];

  protected edit(row: UnitRow): void {
    this.editing.set(this.unitOf(row));
  }

  protected async remove(row: UnitRow): Promise<void> {
    if (!confirm(`Supprimer l'exemplaire ${row.serialNumber} ?`)) {
      return;
    }
    try {
      await this.unitService.delete(row.id);
      this.toast.success(`L'exemplaire ${row.serialNumber} a été supprimé.`);
      if (this.pageRows().length === 1 && this.page() > 1) {
        // The page is now empty: show the previous one.
        this.page.update((page) => page - 1);
      }
      this.units.reload();
    } catch (error) {
      this.toast.error(
        error instanceof UnitInUseError
          ? `L'exemplaire ${row.serialNumber} a un historique de maintenance : il ne peut pas être supprimé. Pour le sortir du parc, enregistrez une maintenance « Hors service ».`
          : 'La suppression a échoué.',
      );
    }
  }

  protected closeUnitDialog(): void {
    this.adding.set(false);
    this.editing.set(undefined);
  }

  /** Reloads the units: their state or room may have changed. */
  protected reloadUnits(): void {
    this.units.reload();
  }

  private unitOf(row: UnitRow): EquipmentUnit | undefined {
    return this.unitList().find((unit) => unit.id === row.id);
  }

  private toRow(unit: EquipmentUnit): UnitRow {
    return {
      id: unit.id,
      serialNumber: unit.serialNumber,
      status: EQUIPMENT_STATUS_LABELS[unit.status],
      room: unit.roomLabel ?? 'Aucune salle',
      purchaseDate: unit.purchaseDate
        ? formatDate(unit.purchaseDate, 'dd/MM/yyyy', this.locale)
        : '—',
    };
  }
}
