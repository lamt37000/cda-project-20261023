import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EquipmentUnit } from '../../../models/equipment.models';
import {
  DuplicateSerialNumberError,
  EquipmentUnitService,
} from '../../../services/data/equipment/equipment-unit.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { EquipmentUnitDialog } from './equipment-unit-dialog';

/** A broken bench: it is in no room. */
const UNIT: EquipmentUnit = {
  id: 28,
  equipmentId: 6,
  serialNumber: 'BM300-1905-061',
  status: 'BROKEN',
  purchaseDate: '2022-05-12',
  roomId: null,
  roomLabel: null,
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

  it('adds one unit per serial number typed, with state, purchase date and room', async () => {
    const fixture = await createDialog(null);
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);

    expect(fixture.nativeElement.querySelector('h2').textContent).toContain(
      'Ajouter des exemplaires',
    );
    expect(field(fixture, 'unit-serial-number')).toBeNull();
    // Spaces and empty lines are ignored.
    type(field(fixture, 'unit-serial-numbers'), ' BM300-2207-401 \n\nBM300-2207-455\n');
    type(field(fixture, 'unit-purchase-date'), '2026-12-01');
    type(field(fixture, 'unit-room'), '1');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('#unit-serial-numbers-hint').textContent).toContain(
      'Exemplaires à ajouter : 2',
    );
    await submit(fixture);

    expect(service.createUnits).toHaveBeenCalledWith({
      equipmentId: 6,
      serialNumbers: ['BM300-2207-401', 'BM300-2207-455'],
      status: 'GOOD',
      purchaseDate: '2026-12-01',
      roomId: 1,
    });
    expect(saved).toHaveBeenCalled();
    expect(toastMessages()).toEqual(['2 exemplaires ont été ajoutés.']);
  });

  it('asks for at least one serial number', async () => {
    const fixture = await createDialog(null);

    type(field(fixture, 'unit-serial-numbers'), '  \n ');
    await submit(fixture);

    expect(service.createUnits).not.toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('#unit-serial-numbers-error')?.textContent,
    ).toContain('Saisissez au moins un n° de série.');
  });

  it('refuses the same serial number typed twice, case ignored', async () => {
    const fixture = await createDialog(null);

    type(field(fixture, 'unit-serial-numbers'), 'AB-1\nab-1');
    await submit(fixture);

    expect(service.createUnits).not.toHaveBeenCalled();
    expect(
      fixture.nativeElement.querySelector('#unit-serial-numbers-error')?.textContent,
    ).toContain('Le n° « ab-1 » est saisi deux fois.');
  });

  it('tells which serial number is already used by another unit', async () => {
    service.createUnits.mockRejectedValue(new DuplicateSerialNumberError('TC24F81-0093'));
    const fixture = await createDialog(null);

    type(field(fixture, 'unit-serial-numbers'), 'TC24F81-0093');
    await submit(fixture);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Le n° de série « TC24F81-0093 » est déjà utilisé',
    );
  });

  it('is pre-filled with the unit to edit, its state shown but not editable', async () => {
    const fixture = await createDialog();

    expect(fixture.nativeElement.querySelector('h2').textContent).toContain(
      "Modifier l'exemplaire",
    );
    expect(field(fixture, 'unit-serial-numbers')).toBeNull();
    expect(field(fixture, 'unit-serial-number').value).toBe('BM300-1905-061');
    expect(field(fixture, 'unit-status')).toBeNull();
    expect(fixture.nativeElement.querySelector('#unit-status-fixed').textContent).toContain(
      'Hors service',
    );
    expect(field(fixture, 'unit-purchase-date').value).toBe('2022-05-12');
    expect(field(fixture, 'unit-room').value).toBe('');
  });

  it('saves the unit, with no room when « Aucune salle » is chosen', async () => {
    const fixture = await createDialog();

    type(field(fixture, 'unit-serial-number'), ' BM-0007 ');
    type(field(fixture, 'unit-room'), '');
    await submit(fixture);

    expect(service.update).toHaveBeenCalledWith(28, {
      serialNumber: 'BM-0007',
      purchaseDate: '2022-05-12',
      roomId: null,
    });
    expect(toastMessages()).toEqual(["L'exemplaire BM-0007 a été modifié."]);
  });

  it('refuses a room for a « Hors service » unit', async () => {
    const fixture = await createDialog();

    type(field(fixture, 'unit-room'), '1');
    await submit(fixture);

    expect(service.update).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#unit-room-error')?.textContent).toContain(
      'Un exemplaire Hors service ne peut pas être placé dans une salle.',
    );
  });

  it('refuses a room for new units added « Hors service »', async () => {
    const fixture = await createDialog(null);

    type(field(fixture, 'unit-serial-numbers'), 'BM300-2207-401');
    type(field(fixture, 'unit-status'), 'BROKEN');
    type(field(fixture, 'unit-room'), '1');
    await submit(fixture);

    expect(service.createUnits).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#unit-room-error')).not.toBeNull();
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

  it('refuses a serial number made only of spaces', async () => {
    const fixture = await createDialog();

    type(field(fixture, 'unit-serial-number'), '    ');
    await submit(fixture);

    expect(service.update).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#unit-serial-number-error')?.textContent).toContain(
      'Le n° de série est obligatoire.',
    );
  });

  it('tells when the serial number is already used and stays open', async () => {
    service.update.mockRejectedValue(new DuplicateSerialNumberError('BM300-1904-112'));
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
