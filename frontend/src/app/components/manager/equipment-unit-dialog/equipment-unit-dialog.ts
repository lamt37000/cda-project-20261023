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
import { applyWhen, form, FormField, submit, validate } from '@angular/forms/signals';
import { HlmLabel } from '@spartan-ng/helm/label';
import {
  EquipmentStatus,
  EquipmentUnit,
  EQUIPMENT_STATUS_LABELS,
  EQUIPMENT_STATUS_OPTIONS,
} from '../../../models/equipment.models';
import {
  BrokenUnitInRoomError,
  DuplicateSerialNumberError,
  EquipmentUnitService,
} from '../../../services/data/equipment/equipment-unit.service';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';
import { trimmedText } from '../../../shared/ui/form-validators';
import { ToastService } from '../../../shared/ui/toast/toast.service';

const BROKEN_IN_ROOM_MESSAGE = 'Un exemplaire Hors service ne peut pas être placé dans une salle.';

/** Most units added at once. */
const MAX_COUNT = 50;
/** Longest serial number (column `serial_number`). */
const MAX_LENGTH = 50;

/** The serial numbers typed in the text area, one per line, without the empty lines. */
export function parseSerialNumbers(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

/** Error message for the typed serial numbers, or undefined when they are valid. */
function serialNumbersError(serialNumbers: string[]): string | undefined {
  if (serialNumbers.length === 0) {
    return 'Saisissez au moins un n° de série.';
  }
  if (serialNumbers.length > MAX_COUNT) {
    return `${MAX_COUNT} exemplaires maximum à la fois.`;
  }
  const tooLong = serialNumbers.find((serial) => serial.length > MAX_LENGTH);
  if (tooLong) {
    return `Le n° « ${tooLong} » fait plus de ${MAX_LENGTH} caractères.`;
  }
  const twice = serialNumbers.find((serial, index) =>
    serialNumbers.slice(0, index).some((other) => other.toLowerCase() === serial.toLowerCase()),
  );
  return twice ? `Le n° « ${twice} » est saisi deux fois.` : undefined;
}

/** Values of the form. The room id is a string: the value of a <select> ('' = no room). */
type UnitForm = {
  /** Serial numbers of the units to add, one per line (creation only). */
  serialNumbers: string;
  /** Serial number of the unit (edition only). */
  serialNumber: string;
  /** State of the new units (creation only: then it changes with a maintenance). */
  status: EquipmentStatus;
  /** `yyyy-MM-dd`, or empty. */
  purchaseDate: string;
  roomId: string;
};

function toForm(unit: EquipmentUnit | undefined): UnitForm {
  return {
    serialNumbers: '',
    serialNumber: unit?.serialNumber ?? '',
    status: unit?.status ?? 'GOOD',
    purchaseDate: unit?.purchaseDate ?? '',
    roomId: unit?.roomId === null || unit?.roomId === undefined ? '' : String(unit.roomId),
  };
}

/** Message shown in the dialog when the save fails. */
function saveErrorMessage(error: unknown): string {
  if (error instanceof DuplicateSerialNumberError) {
    return `Le n° de série « ${error.serialNumber} » est déjà utilisé par un autre exemplaire.`;
  }
  if (error instanceof BrokenUnitInRoomError) {
    return BROKEN_IN_ROOM_MESSAGE;
  }
  return "L'enregistrement a échoué.";
}

/**
 * Add units to an equipment (no `unit`): one unit per serial number typed, or edit one unit,
 * in a modal dialog.
 * The room is free whatever the state: a broken unit stays in its room until it is moved out here.
 * The state is chosen for new units only: then it changes with a maintenance.
 */
@Component({
  selector: 'app-equipment-unit-dialog',
  imports: [FormField, FORM_CONTROLS, HlmLabel],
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
  protected readonly statusLabel = (unit: EquipmentUnit) => EQUIPMENT_STATUS_LABELS[unit.status];
  private readonly rooms = resource({ loader: () => this.unitService.getRooms() });
  protected readonly roomOptions = computed(() =>
    this.rooms.hasValue() ? this.rooms.value() : [],
  );

  protected readonly model = linkedSignal(() => toForm(this.unit()));
  /** « Hors service »: the state of the unit, or the state chosen for the new units. */
  private readonly isBroken = computed(
    () => (this.unit()?.status ?? this.model().status) === 'BROKEN',
  );
  /** Number of units that the typed serial numbers will add. */
  protected readonly newCount = computed(
    () => parseSerialNumbers(this.model().serialNumbers).length,
  );
  protected readonly unitForm = form(this.model, (path) => {
    // Creation: the list of serial numbers.
    validate(path.serialNumbers, ({ value }) => {
      const message = this.isEdit() ? undefined : serialNumbersError(parseSerialNumbers(value()));
      return message ? { kind: 'serialNumbers', message } : undefined;
    });
    // A « Hors service » unit cannot be put in a room.
    validate(path.roomId, ({ value }) =>
      this.isBroken() && value() !== ''
        ? { kind: 'brokenInRoom', message: BROKEN_IN_ROOM_MESSAGE }
        : undefined,
    );
    // Edition: the serial number of the unit. Spaces alone are refused, like an empty field.
    applyWhen(
      path.serialNumber,
      () => this.isEdit(),
      (serialNumber) => trimmedText(serialNumber, MAX_LENGTH, 'Le n° de série'),
    );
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
          await this.unitService.update(unit.id, { serialNumber, purchaseDate, roomId });
          this.toast.success(`L'exemplaire ${serialNumber} a été modifié.`);
        } else {
          const serialNumbers = parseSerialNumbers(values.serialNumbers);
          const count = serialNumbers.length;
          await this.unitService.createUnits({
            equipmentId: this.equipmentId(),
            serialNumbers,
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
        this.saveError.set(saveErrorMessage(error));
      }
    });
  }
}
