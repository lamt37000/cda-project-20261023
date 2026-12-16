import { DatePipe, formatCurrency, formatDate } from '@angular/common';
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
 * Maintenance history of a unit, and form to record a new one or to correct one.
 * A new maintenance gives its « État après intervention » to the unit; when it is « Hors service »,
 * the unit leaves its room. A maintenance is never deleted: the history explains the state of the
 * unit. A correction changes the date, the worker, the cost and the description, not the state.
 */
@Component({
  selector: 'app-equipment-maintenance-dialog',
  imports: [DataTable, DatePipe, FormField, FORM_CONTROLS, HlmInput, HlmLabel],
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
  protected readonly editLabel = (row: MaintenanceRow) => `Modifier la maintenance du ${row.date}`;

  /** The maintenance being corrected in the form, or undefined for a new one. */
  protected readonly editing = signal<EquipmentMaintenance | undefined>(undefined);
  private readonly formTitle = viewChild.required<ElementRef<HTMLElement>>('formTitle');

  protected readonly statuses = EQUIPMENT_STATUS_OPTIONS;
  // linkedSignal: the form is filled once the `unit` input is known.
  protected readonly model = linkedSignal(() => this.emptyForm());
  /** « Hors service » chosen for a unit in a room: the dialog warns that it will leave it. */
  protected readonly leavesRoom = computed(
    () => !this.editing() && this.model().statusAfter === 'BROKEN' && this.unit().roomId !== null,
  );
  /** Label of the state after the maintenance being corrected, e.g. « Bon ». */
  protected readonly editingStatusLabel = computed(() => {
    const maintenance = this.editing();
    return maintenance ? EQUIPMENT_STATUS_LABELS[maintenance.statusAfter] : '';
  });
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
      const fields = {
        date: values.date,
        personId: Number(values.personId),
        cost: values.cost,
        description: values.description.trim(),
      };
      const editing = this.editing();
      try {
        if (editing) {
          // A correction: the state of the unit does not change, so `saved` is not emitted.
          await this.maintenanceService.update(editing.id, fields);
        } else {
          await this.maintenanceService.create({
            ...fields,
            unitId: this.unit().id,
            statusAfter: values.statusAfter,
          });
          this.saved.emit();
          // The new maintenance is the most recent one: it is on the first page.
          this.page.set(1);
        }
        this.cancelEdit();
        this.history.reload();
      } catch {
        this.error.set("L'enregistrement de la maintenance a échoué.");
      }
    });
  }

  /** Fills the form with the maintenance of the row, to correct it. */
  protected edit(row: MaintenanceRow): void {
    const maintenance = this.history.value()?.find((item) => item.id === row.id);
    if (!maintenance) {
      return;
    }
    this.error.set(null);
    this.editing.set(maintenance);
    this.model.set({
      date: maintenance.date,
      personId: String(maintenance.personId),
      cost: maintenance.cost,
      description: maintenance.description,
      statusAfter: maintenance.statusAfter,
    });
    this.maintenanceForm().reset();
    // The form is below the table: move the focus to it.
    this.formTitle().nativeElement.focus();
  }

  /** Back to the form of a new maintenance. */
  protected cancelEdit(): void {
    this.editing.set(undefined);
    this.model.set(this.emptyForm());
    this.maintenanceForm().reset();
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
