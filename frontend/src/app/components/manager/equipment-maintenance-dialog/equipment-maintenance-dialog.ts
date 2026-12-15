import { formatCurrency, formatDate } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  LOCALE_ID,
  output,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, min, required, submit } from '@angular/forms/signals';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import {
  EquipmentMaintenance,
  EquipmentStatus,
  EquipmentUnit,
  EQUIPMENT_STATUS_LABELS,
  EQUIPMENT_STATUS_OPTIONS,
} from '../../../models/equipment.models';
import { EquipmentMaintenanceService } from '../../../services/data/equipment/equipment-maintenance.service';
import { DataTable, DataTableColumn } from '../../../shared/ui/data-table/data-table';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';
import { trimmedText } from '../../../shared/ui/form-validators';

/** One line of the history table. */
type MaintenanceRow = {
  id: number;
  date: string;
  person: string;
  description: string;
  cost: string;
  /** State of the unit after the maintenance, e.g. « Bon ». */
  statusAfter: string;
};

/** Values of the form. The person id is a string: the value of a <select>. */
type MaintenanceForm = {
  date: string;
  personId: string;
  cost: number | null;
  description: string;
  statusAfter: EquipmentStatus;
};

/**
 * Maintenance history of a unit, and form to record a new one.
 * The unit takes the « État après intervention »; when it is « Hors service », it leaves its room.
 */
@Component({
  selector: 'app-equipment-maintenance-dialog',
  imports: [DataTable, FormField, FORM_CONTROLS, HlmInput, HlmLabel],
  templateUrl: './equipment-maintenance-dialog.html',
})
export class EquipmentMaintenanceDialog {
  readonly unit = input.required<EquipmentUnit>();
  /** Emitted after a new maintenance: the state or the room of the unit may have changed. */
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly maintenanceService = inject(EquipmentMaintenanceService);
  private readonly locale = inject(LOCALE_ID);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** Shown in the dialog: a toast would be inert behind the modal dialog. */
  protected readonly error = signal<string | null>(null);

  private readonly technicians = resource({
    loader: () => this.maintenanceService.getTechnicians(),
  });
  protected readonly technicianOptions = computed(() =>
    this.technicians.hasValue() ? this.technicians.value() : [],
  );
  private readonly history = resource({
    params: () => this.unit().id,
    loader: ({ params: unitId }) => this.maintenanceService.getHistory(unitId),
  });
  private readonly rows = computed(() =>
    this.history.hasValue() ? this.history.value().map((item) => this.toRow(item)) : [],
  );

  // The whole history is loaded: the table shows it 5 lines at a time.
  protected readonly pageSize = 5;
  protected readonly page = signal(1);
  protected readonly total = computed(() => this.rows().length);
  protected readonly pageRows = computed(() =>
    this.rows().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize),
  );

  protected readonly columns: DataTableColumn<MaintenanceRow>[] = [
    { accessorKey: 'date', header: 'Date', style: { width: '110px' } },
    { accessorKey: 'person', header: 'Intervenant', style: { width: '150px' } },
    {
      accessorKey: 'description',
      header: 'Description',
      style: { cellClass: 'whitespace-normal' },
    },
    { accessorKey: 'cost', header: 'Coût', style: { width: '100px' } },
    { accessorKey: 'statusAfter', header: 'État après', style: { width: '120px' } },
  ];
  protected readonly deleteLabel = (row: MaintenanceRow) =>
    `Supprimer la maintenance du ${row.date}`;

  protected readonly statuses = EQUIPMENT_STATUS_OPTIONS;
  // linkedSignal: the form is filled once the `unit` input is known.
  protected readonly model = linkedSignal(() => this.emptyForm());
  /** « Hors service » chosen for a unit in a room: the dialog warns that it will leave it. */
  protected readonly leavesRoom = computed(
    () => this.model().statusAfter === 'BROKEN' && this.unit().roomId !== null,
  );
  protected readonly maintenanceForm = form(this.model, (path) => {
    required(path.date, { message: 'La date est obligatoire.' });
    required(path.personId, { message: "Choisissez l'intervenant." });
    min(path.cost, 0, { message: 'Le coût ne peut pas être négatif.' });
    trimmedText(path.description, 1000, 'La description');
  });

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.error.set(null);
    await submit(this.maintenanceForm, async () => {
      const values = this.model();
      try {
        await this.maintenanceService.create({
          unitId: this.unit().id,
          date: values.date,
          personId: Number(values.personId),
          cost: values.cost,
          description: values.description.trim(),
          statusAfter: values.statusAfter,
        });
        this.saved.emit();
        this.model.set(this.emptyForm());
        this.maintenanceForm().reset();
        // The new maintenance is the most recent one: it is on the first page.
        this.page.set(1);
        this.history.reload();
      } catch {
        this.error.set("L'enregistrement de la maintenance a échoué.");
      }
    });
  }

  protected async remove(row: MaintenanceRow): Promise<void> {
    if (!confirm(`Supprimer la maintenance du ${row.date} ?`)) {
      return;
    }
    this.error.set(null);
    try {
      await this.maintenanceService.delete(row.id);
      if (this.pageRows().length === 1 && this.page() > 1) {
        // The page is now empty: show the previous one.
        this.page.update((page) => page - 1);
      }
      this.history.reload();
    } catch {
      this.error.set('La suppression a échoué.');
    }
  }

  private toRow(maintenance: EquipmentMaintenance): MaintenanceRow {
    return {
      id: maintenance.id,
      date: formatDate(maintenance.date, 'dd/MM/yyyy', this.locale),
      person: maintenance.personName,
      description: maintenance.description,
      cost:
        maintenance.cost === null ? '—' : formatCurrency(maintenance.cost, this.locale, '€', 'EUR'),
      statusAfter: EQUIPMENT_STATUS_LABELS[maintenance.statusAfter],
    };
  }

  /** Empty form: today, no maintenance worker chosen yet, the current state of the unit. */
  private emptyForm(): MaintenanceForm {
    return {
      date: formatDate(new Date(), 'yyyy-MM-dd', this.locale),
      personId: '',
      cost: null,
      description: '',
      statusAfter: this.unit().status,
    };
  }
}
