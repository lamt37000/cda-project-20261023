import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Equipment } from '../../../models/equipment.models';
import {
  DuplicateEquipmentCodeError,
  EquipmentService,
} from '../../../services/data/equipment/equipment.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { EquipmentEditDialog } from './equipment-edit-dialog';

const EQUIPMENT: Equipment = {
  id: 1,
  code: 'MAT-01',
  name: 'Tapis de course',
  description: 'Tapis de course électrique.',
  reference: 'TC-2000',
  type: 'CARDIO',
};

describe('EquipmentEditDialog', () => {
  let create: Mock<EquipmentService['create']>;
  let update: Mock<EquipmentService['update']>;

  async function createDialog(
    equipment: Equipment | null = EQUIPMENT,
  ): Promise<ComponentFixture<EquipmentEditDialog>> {
    const service: EquipmentService = {
      search: vi.fn(),
      getById: vi.fn(),
      create,
      update,
      delete: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [EquipmentEditDialog],
      providers: [{ provide: EquipmentService, useValue: service }],
    });
    const fixture = TestBed.createComponent(EquipmentEditDialog);
    fixture.componentRef.setInput('equipment', equipment ?? undefined);
    await fixture.whenStable();
    return fixture;
  }

  /** An `<input>`, `<select>` or `<textarea>`: all three have a `value`. */
  function field(fixture: ComponentFixture<EquipmentEditDialog>, id: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`#${id}`);
  }

  /** Types `value` in a text field, or chooses it in a `<select>`. */
  function type(element: HTMLInputElement, value: string): void {
    element.value = value;
    element.dispatchEvent(new Event('input'));
  }

  async function submit(fixture: ComponentFixture<EquipmentEditDialog>): Promise<void> {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  /** Messages shown in the toasts. */
  function toastMessages(): string[] {
    return TestBed.inject(ToastService)
      .toasts()
      .map((toast) => toast.message);
  }

  beforeEach(() => {
    create = vi.fn<EquipmentService['create']>(async (data) => ({ ...data, id: 99 }));
    update = vi.fn<EquipmentService['update']>(async (id, data) => ({ ...data, id }));
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.dispatchEvent(new Event('close'));
    });
  });

  it('opens as a modal pre-filled with the equipment', async () => {
    const fixture = await createDialog();

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Modifier le matériel');
    expect(field(fixture, 'equipment-code').value).toBe('MAT-01');
    expect(field(fixture, 'equipment-reference').value).toBe('TC-2000');
    expect(field(fixture, 'equipment-name').value).toBe('Tapis de course');
    expect(field(fixture, 'equipment-type').value).toBe('CARDIO');
    expect(field(fixture, 'equipment-description').value).toBe('Tapis de course électrique.');
  });

  it('saves the changes, then emits saved and closes', async () => {
    const fixture = await createDialog();
    const saved = vi.fn();
    const closed = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    fixture.componentInstance.closed.subscribe(closed);

    type(field(fixture, 'equipment-type'), 'STRENGTH');
    await submit(fixture);

    expect(update).toHaveBeenCalledWith(1, {
      code: 'MAT-01',
      name: 'Tapis de course',
      reference: 'TC-2000',
      type: 'STRENGTH',
      description: 'Tapis de course électrique.',
    });
    expect(saved).toHaveBeenCalled();
    expect(closed).toHaveBeenCalled();
    expect(toastMessages()).toEqual(['Le matériel « Tapis de course » a été modifié.']);
  });

  it('creates a new equipment with trimmed texts', async () => {
    const fixture = await createDialog(null);

    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Nouveau matériel');
    type(field(fixture, 'equipment-code'), '  MAT-07 ');
    type(field(fixture, 'equipment-name'), 'Rameur');
    type(field(fixture, 'equipment-type'), 'STRENGTH');
    await submit(fixture);

    expect(create).toHaveBeenCalledWith({
      code: 'MAT-07',
      name: 'Rameur',
      reference: '',
      type: 'STRENGTH',
      description: '',
    });
    expect(toastMessages()).toEqual(['Le matériel « Rameur » a été créé.']);
  });

  it('does not save an empty form and shows the errors', async () => {
    const fixture = await createDialog(null);

    await submit(fixture);

    expect(create).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#equipment-code-error')?.textContent).toContain(
      'Le code est obligatoire.',
    );
    expect(fixture.nativeElement.querySelector('#equipment-name-error')?.textContent).toContain(
      'Le libellé est obligatoire.',
    );
  });

  it('tells when the code is already used and stays open', async () => {
    update.mockRejectedValue(new DuplicateEquipmentCodeError('MAT-01'));
    const fixture = await createDialog();
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    await submit(fixture);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'déjà utilisé',
    );
    expect(toastMessages()).toEqual([]);
    expect(closed).not.toHaveBeenCalled();
  });

  it('shows a generic error when saving fails', async () => {
    update.mockRejectedValue(new Error('boom'));
    const fixture = await createDialog();

    await submit(fixture);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('échoué');
  });
});
