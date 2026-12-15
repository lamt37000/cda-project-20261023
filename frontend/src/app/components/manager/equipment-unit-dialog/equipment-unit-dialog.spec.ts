import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EquipmentUnit } from '../../../models/equipment.models';
import {
  DuplicateSerialNumberError,
  EquipmentUnitService,
} from '../../../services/data/equipment/equipment-unit.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { EquipmentUnitDialog } from './equipment-unit-dialog';

/** A broken bench, still in the main room. */
const UNIT: EquipmentUnit = {
  id: 28,
  equipmentId: 6,
  serialNumber: 'BM-300-004',
  status: 'BROKEN',
  purchaseDate: '2022-05-12',
  roomId: 3,
  roomLabel: 'Salle principale',
};

describe('EquipmentUnitDialog', () => {
  let service: {
    getRooms: Mock<EquipmentUnitService['getRooms']>;
    createUnits: Mock<EquipmentUnitService['createUnits']>;
    update: Mock<EquipmentUnitService['update']>;
  };

  async function createDialog(
    unit: EquipmentUnit | null = UNIT,
  ): Promise<ComponentFixture<EquipmentUnitDialog>> {
    TestBed.configureTestingModule({
      imports: [EquipmentUnitDialog],
      providers: [{ provide: EquipmentUnitService, useValue: service }],
    });
    const fixture = TestBed.createComponent(EquipmentUnitDialog);
    fixture.componentRef.setInput('equipmentId', 6);
    fixture.componentRef.setInput('unit', unit ?? undefined);
    await fixture.whenStable();
    return fixture;
  }

  /** An `<input>` or a `<select>`: both have a `value`. */
  function field(fixture: ComponentFixture<EquipmentUnitDialog>, id: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`#${id}`);
  }

  /** Types `value` in a text field, or chooses it in a `<select>`. */
  function type(element: HTMLInputElement, value: string): void {
    element.value = value;
    element.dispatchEvent(new Event('input'));
  }

  async function submit(fixture: ComponentFixture<EquipmentUnitDialog>): Promise<void> {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  function toastMessages(): string[] {
    return TestBed.inject(ToastService)
      .toasts()
      .map((toast) => toast.message);
  }

  beforeEach(() => {
    service = {
      getRooms: vi.fn(async () => [
        { id: 1, label: 'Salle 1' },
        { id: 3, label: 'Salle principale' },
      ]),
      createUnits: vi.fn(async () => undefined),
      update: vi.fn(async () => undefined),
    };
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.dispatchEvent(new Event('close'));
    });
  });

  it('adds several units: number, state, purchase date and room', async () => {
    const fixture = await createDialog(null);
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);

    expect(fixture.nativeElement.querySelector('h2').textContent).toContain(
      'Ajouter des exemplaires',
    );
    expect(field(fixture, 'unit-serial-number')).toBeNull();
    type(field(fixture, 'unit-count'), '3');
    type(field(fixture, 'unit-purchase-date'), '2026-12-01');
    type(field(fixture, 'unit-room'), '1');
    await submit(fixture);

    expect(service.createUnits).toHaveBeenCalledWith({
      equipmentId: 6,
      count: 3,
      status: 'GOOD',
      purchaseDate: '2026-12-01',
      roomId: 1,
    });
    expect(saved).toHaveBeenCalled();
    expect(toastMessages()).toEqual(['3 exemplaires ont été ajoutés.']);
  });

  it('refuses a number of units that is not between 1 and 50', async () => {
    const fixture = await createDialog(null);

    type(field(fixture, 'unit-count'), '51');
    await submit(fixture);

    expect(service.createUnits).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#unit-count-error')?.textContent).toContain(
      '50 exemplaires maximum',
    );
  });

  it('is pre-filled with the unit to edit: a broken unit can stay in its room', async () => {
    const fixture = await createDialog();

    expect(fixture.nativeElement.querySelector('h2').textContent).toContain(
      "Modifier l'exemplaire",
    );
    expect(field(fixture, 'unit-count')).toBeNull();
    expect(field(fixture, 'unit-serial-number').value).toBe('BM-300-004');
    expect(field(fixture, 'unit-status').value).toBe('BROKEN');
    expect(field(fixture, 'unit-purchase-date').value).toBe('2022-05-12');
    expect(field(fixture, 'unit-room').value).toBe('3');
  });

  it('saves the unit, with no room when « Aucune salle » is chosen', async () => {
    const fixture = await createDialog();

    type(field(fixture, 'unit-serial-number'), ' BM-0007 ');
    type(field(fixture, 'unit-room'), '');
    await submit(fixture);

    expect(service.update).toHaveBeenCalledWith(28, {
      serialNumber: 'BM-0007',
      status: 'BROKEN',
      purchaseDate: '2022-05-12',
      roomId: null,
    });
    expect(toastMessages()).toEqual(["L'exemplaire BM-0007 a été modifié."]);
  });

  it('asks for the serial number of a unit', async () => {
    const fixture = await createDialog();

    type(field(fixture, 'unit-serial-number'), '');
    await submit(fixture);

    expect(service.update).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#unit-serial-number-error')?.textContent).toContain(
      'Le n° de série est obligatoire.',
    );
  });

  it('tells when the serial number is already used and stays open', async () => {
    service.update.mockRejectedValue(new DuplicateSerialNumberError('BM-300-001'));
    const fixture = await createDialog();
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    await submit(fixture);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'déjà utilisé',
    );
    expect(closed).not.toHaveBeenCalled();
  });
});
