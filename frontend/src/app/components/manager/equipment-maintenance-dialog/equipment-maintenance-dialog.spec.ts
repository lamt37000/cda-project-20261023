import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { EquipmentMaintenance, EquipmentUnit } from '../../../models/equipment.models';
import { EquipmentMaintenanceService } from '../../../services/data/equipment/equipment-maintenance.service';
import { EquipmentMaintenanceDialog } from './equipment-maintenance-dialog';

/** A treadmill to repair, in the main room. */
const UNIT: EquipmentUnit = {
  id: 1,
  equipmentId: 1,
  serialNumber: 'TC24F81-0093',
  status: 'TO_REPAIR',
  purchaseDate: null,
  roomId: 3,
  roomLabel: 'Salle principale',
};

/** 7 maintenances, most recent first, so that the history has 2 pages of 5. */
const HISTORY: EquipmentMaintenance[] = Array.from({ length: 7 }, (_, index) => ({
  id: 7 - index,
  date: `2026-0${9 - index}-01`,
  description: `Maintenance ${7 - index}`,
  personId: 32,
  personName: 'Bastien Roux',
  cost: index === 0 ? 120 : null,
  statusAfter: index === 0 ? 'TO_REPAIR' : 'GOOD',
}));

describe('EquipmentMaintenanceDialog', () => {
  let service: {
    getTechnicians: Mock<EquipmentMaintenanceService['getTechnicians']>;
    getHistory: Mock<EquipmentMaintenanceService['getHistory']>;
    create: Mock<EquipmentMaintenanceService['create']>;
    update: Mock<EquipmentMaintenanceService['update']>;
  };

  async function createDialog(unit = UNIT): Promise<ComponentFixture<EquipmentMaintenanceDialog>> {
    TestBed.configureTestingModule({
      imports: [EquipmentMaintenanceDialog],
      providers: [{ provide: EquipmentMaintenanceService, useValue: service }],
    });
    const fixture = TestBed.createComponent(EquipmentMaintenanceDialog);
    fixture.componentRef.setInput('unit', unit);
    await fixture.whenStable();
    return fixture;
  }

  function rowTexts(fixture: ComponentFixture<EquipmentMaintenanceDialog>): string[] {
    return Array.from(fixture.nativeElement.querySelectorAll('tbody tr'), (row: Element) =>
      (row.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  function field(
    fixture: ComponentFixture<EquipmentMaintenanceDialog>,
    id: string,
  ): HTMLInputElement {
    return fixture.nativeElement.querySelector(`#${id}`);
  }

  /** Types `value` in a text field, or chooses it in a `<select>`. */
  function type(element: HTMLInputElement, value: string): void {
    element.value = value;
    element.dispatchEvent(new Event('input'));
  }

  async function submit(fixture: ComponentFixture<EquipmentMaintenanceDialog>): Promise<void> {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  beforeEach(() => {
    service = {
      getTechnicians: vi.fn(async () => [
        { id: 32, label: 'Bastien Roux (Réparateur)' },
        { id: 34, label: 'Karim André (Dépanneur)' },
      ]),
      getHistory: vi.fn(async () => HISTORY),
      create: vi.fn(async () => undefined),
      update: vi.fn(async () => undefined),
    };
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('shows the history 5 lines at a time, with formatted dates and costs', async () => {
    const fixture = await createDialog();

    expect(service.getHistory).toHaveBeenCalledWith(1);
    const rows = rowTexts(fixture);
    expect(rows).toHaveLength(5);
    expect(rows[0]).toBe('01/09/2026 Bastien Roux Maintenance 7 120,00 € À réparer');
    expect(rows[1]).toBe('01/08/2026 Bastien Roux Maintenance 6 — Bon');

    fixture.nativeElement.querySelector('button[aria-label="Page 2"]').click();
    await fixture.whenStable();
    expect(rowTexts(fixture)).toHaveLength(2);
  });

  it('proposes the repairers and breakdown workers, none chosen yet', async () => {
    const fixture = await createDialog();

    const options = fixture.nativeElement.querySelectorAll('#maintenance-person option');
    expect(Array.from(options, (o: HTMLOptionElement) => o.textContent?.trim())).toEqual([
      "Choisir l'intervenant",
      'Bastien Roux (Réparateur)',
      'Karim André (Dépanneur)',
    ]);
    expect(field(fixture, 'maintenance-person').value).toBe('');
  });

  it('proposes the current state of the unit as state after the maintenance', async () => {
    const fixture = await createDialog();

    expect(field(fixture, 'maintenance-status-after').value).toBe('TO_REPAIR');
  });

  it('warns that a unit still broken after the maintenance leaves its room', async () => {
    const fixture = await createDialog();
    expect(fixture.nativeElement.querySelector('#maintenance-leaves-room')).toBeNull();

    type(field(fixture, 'maintenance-status-after'), 'BROKEN');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('#maintenance-leaves-room')?.textContent).toContain(
      'Il sera retiré de sa salle (Salle principale).',
    );
  });

  it('does not warn for a unit that is in no room', async () => {
    const fixture = await createDialog({ ...UNIT, roomId: null, roomLabel: null });

    type(field(fixture, 'maintenance-status-after'), 'BROKEN');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('#maintenance-leaves-room')).toBeNull();
  });

  it('records a new maintenance, emits saved and reloads the history', async () => {
    const fixture = await createDialog();
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);

    type(field(fixture, 'maintenance-date'), '2026-12-15');
    type(field(fixture, 'maintenance-person'), '34');
    type(field(fixture, 'maintenance-status-after'), 'GOOD');
    type(field(fixture, 'maintenance-cost'), '49.9');
    type(field(fixture, 'maintenance-description'), '  Changement de la bande. ');
    await submit(fixture);

    expect(service.create).toHaveBeenCalledWith({
      unitId: 1,
      date: '2026-12-15',
      personId: 34,
      cost: 49.9,
      description: 'Changement de la bande.',
      statusAfter: 'GOOD',
    });
    expect(saved).toHaveBeenCalled();
    expect(service.getHistory).toHaveBeenCalledTimes(2);
    expect(field(fixture, 'maintenance-description').value).toBe('');
  });

  it('asks for the maintenance worker and a description, and refuses a negative cost', async () => {
    const fixture = await createDialog();

    type(field(fixture, 'maintenance-cost'), '-5');
    await submit(fixture);

    expect(service.create).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('#maintenance-person-error')?.textContent).toContain(
      "Choisissez l'intervenant.",
    );
    expect(
      fixture.nativeElement.querySelector('#maintenance-description-error')?.textContent,
    ).toContain('La description est obligatoire.');
    expect(fixture.nativeElement.querySelector('#maintenance-cost-error')?.textContent).toContain(
      'négatif',
    );
  });

  it('cannot delete a maintenance: the history explains the state of the unit', async () => {
    const fixture = await createDialog();

    expect(fixture.nativeElement.querySelector('button[aria-label^="Supprimer"]')).toBeNull();
  });

  it('corrects a maintenance of the history, without changing its state', async () => {
    const fixture = await createDialog();
    const saved = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    // The dialog is not really open in the tests: check that the title is given the focus.
    const focus = vi.spyOn(fixture.nativeElement.querySelector('h3'), 'focus');

    fixture.nativeElement
      .querySelector('button[aria-label="Modifier la maintenance du 01/09/2026"]')
      .click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('h3').textContent).toContain(
      'Correction de la maintenance du 01/09/2026',
    );
    expect(focus).toHaveBeenCalled();
    expect(field(fixture, 'maintenance-date').value).toBe('2026-09-01');
    expect(field(fixture, 'maintenance-person').value).toBe('32');
    expect(field(fixture, 'maintenance-description').value).toBe('Maintenance 7');
    // The state after the maintenance is shown, but cannot be changed.
    expect(field(fixture, 'maintenance-status-after')).toBeNull();
    expect(fixture.nativeElement.querySelector('#maintenance-status-fixed').textContent).toContain(
      'À réparer',
    );

    type(field(fixture, 'maintenance-description'), 'Courroie changée.');
    await submit(fixture);

    expect(service.update).toHaveBeenCalledWith(7, {
      date: '2026-09-01',
      personId: 32,
      cost: 120,
      description: 'Courroie changée.',
    });
    expect(service.create).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('h3').textContent).toContain('Nouvelle maintenance');
  });

  it('cancels a correction and goes back to a new maintenance', async () => {
    const fixture = await createDialog();
    fixture.nativeElement
      .querySelector('button[aria-label="Modifier la maintenance du 01/09/2026"]')
      .click();
    await fixture.whenStable();

    const cancel = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('Annuler la correction'));
    cancel?.click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('h3').textContent).toContain('Nouvelle maintenance');
    expect(field(fixture, 'maintenance-description').value).toBe('');
    expect(service.update).not.toHaveBeenCalled();
  });

  it('shows an error when saving fails', async () => {
    service.create.mockRejectedValue(new Error('boom'));
    const fixture = await createDialog();

    type(field(fixture, 'maintenance-person'), '32');
    type(field(fixture, 'maintenance-description'), 'Graissage.');
    await submit(fixture);

    expect(fixture.nativeElement.querySelector('p[role="alert"]')?.textContent).toContain('échoué');
  });
});
