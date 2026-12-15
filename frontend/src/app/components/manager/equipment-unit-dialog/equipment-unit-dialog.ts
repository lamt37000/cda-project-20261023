import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, max, maxLength, required, submit } from '@angular/forms/signals';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import {
  EquipmentStatus,
  EquipmentUnit,
  EQUIPMENT_STATUS_OPTIONS,
} from '../../../models/equipment.models';
import {
  DuplicateSerialNumberError,
  EquipmentUnitService,
} from '../../../services/data/equipment/equipment-unit.service';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';
import { wholeNumber } from '../../../shared/ui/form-validators';
import { ToastService } from '../../../shared/ui/toast/toast.service';

/** Most units added at once. */
const MAX_COUNT = 50;

/** Values of the form. The room id is a string: the value of a <select> ('' = no room). */
type UnitForm = {
  /** Number of units to add (creation only). */
  count: number | null;
  /** Serial number (edition only: it is made automatically at creation). */
  serialNumber: string;
  status: EquipmentStatus;
  /** `yyyy-MM-dd`, or empty. */
  purchaseDate: string;
  roomId: string;
};

function toForm(unit: EquipmentUnit | undefined): UnitForm {
  return {
    count: 1,
    serialNumber: unit?.serialNumber ?? '',
    status: unit?.status ?? 'GOOD',
    purchaseDate: unit?.purchaseDate ?? '',
    roomId: unit?.roomId === null || unit?.roomId === undefined ? '' : String(unit.roomId),
  };
}

/**
 * Add units to an equipment (no `unit`), or edit one unit, in a modal dialog.
 * The room is free whatever the state: a broken unit stays in its room until it is moved out here.
 */
@Component({
  selector: 'app-equipment-unit-dialog',
  imports: [FormField, FORM_CONTROLS, HlmInput, HlmLabel],
  templateUrl: './equipment-unit-dialog.html',
})
export class EquipmentUnitDialog {
  readonly equipmentId = input.required<number>();
  readonly unit = input<EquipmentUnit>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly unitService = inject(EquipmentUnitService);
  private readonly toast = inject(ToastService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** Shown in the dialog: a toast would be inert behind the modal dialog. */
  protected readonly saveError = signal<string | null>(null);
  protected readonly isEdit = computed(() => this.unit() !== undefined);

  protected readonly statuses = EQUIPMENT_STATUS_OPTIONS;
  private readonly rooms = resource({ loader: () => this.unitService.getRooms() });
  protected readonly roomOptions = computed(() =>
    this.rooms.hasValue() ? this.rooms.value() : [],
  );

  protected readonly model = linkedSignal(() => toForm(this.unit()));
  protected readonly unitForm = form(this.model, (path) => {
    wholeNumber(path.count, 1, 'Le nombre');
    max(path.count, MAX_COUNT, { message: `${MAX_COUNT} exemplaires maximum à la fois.` });
    required(path.serialNumber, {
      when: () => this.isEdit(),
      message: 'Le n° de série est obligatoire.',
    });
    maxLength(path.serialNumber, 50, { message: 'Le n° de série fait 50 caractères maximum.' });
  });

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    await submit(this.unitForm, async () => {
      const values = this.model();
      const status = values.status;
      const purchaseDate = values.purchaseDate || null;
      const roomId = values.roomId === '' ? null : Number(values.roomId);
      const unit = this.unit();
      try {
        if (unit) {
          const serialNumber = values.serialNumber.trim();
          await this.unitService.update(unit.id, { serialNumber, status, purchaseDate, roomId });
          this.toast.success(`L'exemplaire ${serialNumber} a été modifié.`);
        } else {
          // The validator makes the count required.
          const count = values.count as number;
          await this.unitService.createUnits({
            equipmentId: this.equipmentId(),
            count,
            status,
            purchaseDate,
            roomId,
          });
          this.toast.success(
            count === 1 ? '1 exemplaire a été ajouté.' : `${count} exemplaires ont été ajoutés.`,
          );
        }
        this.saved.emit();
        this.close();
      } catch (error) {
        this.saveError.set(
          error instanceof DuplicateSerialNumberError
            ? 'Ce n° de série est déjà utilisé par un autre exemplaire.'
            : "L'enregistrement a échoué.",
        );
      }
    });
  }
}
