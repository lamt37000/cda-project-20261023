import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { form, FormField, maxLength, submit } from '@angular/forms/signals';
import { HlmLabel } from '@spartan-ng/helm/label';
import {
  Equipment,
  EquipmentInput,
  EQUIPMENT_TYPE_OPTIONS,
} from '../../../models/equipment.models';
import {
  DuplicateEquipmentCodeError,
  EquipmentService,
} from '../../../services/data/equipment/equipment.service';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';
import { trimmedText } from '../../../shared/ui/form-validators';
import { ToastService } from '../../../shared/ui/toast/toast.service';

/** Values of the form: the equipment without its id. */
type EquipmentForm = EquipmentInput;

function toForm(equipment: Equipment | undefined): EquipmentForm {
  if (!equipment) {
    return { code: '', name: '', reference: '', type: 'CARDIO', description: '' };
  }
  const { code, name, reference, type, description } = equipment;
  return { code, name, reference, type, description };
}

/**
 * Create (no `equipment`) or edit an equipment (the model) in a modal dialog.
 * Its units are added on the page of the equipment.
 */
@Component({
  selector: 'app-equipment-edit-dialog',
  imports: [FormField, FORM_CONTROLS, HlmLabel],
  templateUrl: './equipment-edit-dialog.html',
})
export class EquipmentEditDialog {
  readonly equipment = input<Equipment>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly equipmentService = inject(EquipmentService);
  private readonly toast = inject(ToastService);

  /** Shown in the dialog: a toast would be inert behind the modal dialog. */
  protected readonly saveError = signal<string | null>(null);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly types = EQUIPMENT_TYPE_OPTIONS;

  protected readonly model = linkedSignal(() => toForm(this.equipment()));
  protected readonly equipmentForm = form(this.model, (path) => {
    trimmedText(path.code, 10, 'Le code');
    trimmedText(path.name, 50, 'Le libellé');
    maxLength(path.reference, 50, { message: 'La référence fait 50 caractères maximum.' });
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
    await submit(this.equipmentForm, async () => {
      const values = this.model();
      const data: EquipmentInput = {
        code: values.code.trim(),
        name: values.name.trim(),
        reference: values.reference.trim(),
        type: values.type,
        description: values.description.trim(),
      };
      const equipment = this.equipment();
      try {
        if (equipment) {
          await this.equipmentService.update(equipment.id, data);
          this.toast.success(`Le matériel « ${data.name} » a été modifié.`);
        } else {
          await this.equipmentService.create(data);
          this.toast.success(`Le matériel « ${data.name} » a été créé.`);
        }
        this.saved.emit();
        this.close();
      } catch (error) {
        this.saveError.set(
          error instanceof DuplicateEquipmentCodeError
            ? 'Ce code est déjà utilisé par un autre matériel.'
            : "L'enregistrement a échoué.",
        );
      }
    });
  }
}
