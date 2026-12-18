import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Equipment, EquipmentUnit } from '../../../models/equipment.models';
import { EquipmentMaintenanceService } from '../../../services/data/equipment/equipment-maintenance.service';
import { EquipmentService } from '../../../services/data/equipment/equipment.service';
import {
  EquipmentUnitService,
  UnitInUseError,
} from '../../../services/data/equipment/equipment-unit.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { EquipmentDetailPage } from './equipment-detail-page';

const BENCH: Equipment = {
  id: 6,
  code: 'MAT-06',
  name: 'Banc de musculation',
  description: '',
  reference: 'BM-300',
  type: 'STRENGTH',
};

/** 3 benches: 2 good in the main room, 1 broken in no room. */
const UNITS: EquipmentUnit[] = [
  {
    id: 25,
    equipmentId: 6,
    serialNumber: 'BM300-1904-112',
    status: 'GOOD',
    purchaseDate: '2022-05-12',
    roomId: 3,
    roomLabel: 'Salle principale',
  },
  {
    id: 26,
    equipmentId: 6,
    serialNumber: 'BM300-1904-187',
    status: 'GOOD',
    purchaseDate: null,
    roomId: 3,
    roomLabel: 'Salle principale',
  },
  {
    id: 28,
    equipmentId: 6,
    serialNumber: 'BM300-1905-061',
    status: 'BROKEN',
    purchaseDate: '2022-05-12',
    roomId: null,
    roomLabel: null,
  },
];

describe('EquipmentDetailPage', () => {
  let units: {
    getRooms: Mock<EquipmentUnitService['getRooms']>;
    getUnits: Mock<EquipmentUnitService['getUnits']>;
    delete: Mock<EquipmentUnitService['delete']>;
  };

  async function createPage(
    id = '6',
    serial?: string,
  ): Promise<ComponentFixture<EquipmentDetailPage>> {
    units = {
      getRooms: vi.fn(async () => []),
      getUnits: vi.fn(async () => UNITS),
      delete: vi.fn(async () => undefined),
    };
    TestBed.configureTestingModule({
      imports: [EquipmentDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: EquipmentService,
          useValue: {
            getById: vi.fn(async (equipmentId: number) => (equipmentId === 6 ? BENCH : undefined)),
          },
        },
        { provide: EquipmentUnitService, useValue: units },
        // Used by the maintenance dialog.
        {
          provide: EquipmentMaintenanceService,
          useValue: { getTechnicians: vi.fn(async () => []), getHistory: vi.fn(async () => []) },
        },
      ],
    });
    const fixture = TestBed.createComponent(EquipmentDetailPage);
    // The router gives the id of the URL as a string.
    fixture.componentRef.setInput('id', id);
    fixture.componentRef.setInput('serial', serial);
    await fixture.whenStable();
    return fixture;
  }

  function text(fixture: ComponentFixture<EquipmentDetailPage>, selector: string): string {
    return (fixture.nativeElement.querySelector(selector)?.textContent ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function rowTexts(fixture: ComponentFixture<EquipmentDetailPage>): string[] {
    return Array.from(fixture.nativeElement.querySelectorAll('tbody tr'), (row: Element) =>
      (row.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  function button(
    fixture: ComponentFixture<EquipmentDetailPage>,
    label: string,
  ): HTMLButtonElement {
    return fixture.nativeElement.querySelector(`button[aria-label="${label}"]`);
  }

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('shows the equipment, the badges of its states and a link back to the list', async () => {
    const fixture = await createPage();

    expect(text(fixture, 'h1')).toBe('Banc de musculation');
    expect(text(fixture, 'h1 + p')).toBe('MAT-06 · Force');
    expect(text(fixture, 'ul')).toBe('2 Bon 1 Hors service');
    expect(fixture.nativeElement.querySelector('app-back-link a').getAttribute('href')).toBe(
      '/resources',
    );
  });

  it('lists the units with their state, room and purchase date', async () => {
    const fixture = await createPage();

    expect(units.getUnits).toHaveBeenCalledWith(6);
    expect(rowTexts(fixture)).toEqual([
      'BM300-1904-112 Bon Salle principale 12/05/2022',
      'BM300-1904-187 Bon Salle principale —',
      'BM300-1905-061 Hors service Aucune salle 12/05/2022',
    ]);
  });

  it('shows only the units matching the searched serial number', async () => {
    const fixture = await createPage('6', 'bm300-1905-061');

    expect(rowTexts(fixture)).toEqual(['BM300-1905-061 Hors service Aucune salle 12/05/2022']);
    expect(text(fixture, 'p[role="status"]')).toContain('« bm300-1905-061 »');
    // The badges still count all the units of the equipment.
    expect(text(fixture, 'ul')).toBe('2 Bon 1 Hors service');
  });

  it('tells when no unit matches the searched serial number', async () => {
    const fixture = await createPage('6', 'XYZ');

    expect(rowTexts(fixture)).toEqual(['Aucun exemplaire ne correspond à « XYZ ».']);
  });

  it('tells when the equipment does not exist', async () => {
    const fixture = await createPage('99');

    expect(fixture.nativeElement.textContent).toContain("Ce matériel n'existe pas.");
  });

  it('opens the dialogs to add units, edit a unit and record a maintenance', async () => {
    const fixture = await createPage();

    const add = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((b) => b.textContent?.includes('Ajouter des exemplaires'));
    add?.click();
    await fixture.whenStable();
    expect(text(fixture, 'app-equipment-unit-dialog h2')).toBe('Ajouter des exemplaires');

    fixture.componentInstance['closeUnitDialog']();
    button(fixture, 'Modifier BM300-1904-187').click();
    await fixture.whenStable();
    expect(text(fixture, 'app-equipment-unit-dialog h2')).toBe("Modifier l'exemplaire");

    button(fixture, 'Maintenance de BM300-1905-061').click();
    await fixture.whenStable();
    expect(text(fixture, 'app-equipment-maintenance-dialog h2')).toBe(
      'Maintenance · BM300-1905-061',
    );
  });

  it('reloads the units after a maintenance', async () => {
    const fixture = await createPage();
    button(fixture, 'Maintenance de BM300-1905-061').click();
    await fixture.whenStable();

    fixture.debugElement
      .query((element) => element.name === 'app-equipment-maintenance-dialog')
      .triggerEventHandler('saved');
    await fixture.whenStable();

    expect(units.getUnits).toHaveBeenCalledTimes(2);
  });

  it('deletes a unit after confirmation', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );
    const fixture = await createPage();

    button(fixture, 'Supprimer BM300-1904-187').click();
    await fixture.whenStable();

    expect(units.delete).toHaveBeenCalledWith(26);
    expect(units.getUnits).toHaveBeenCalledTimes(2);
  });

  it('explains why a unit with maintenance cannot be deleted', async () => {
    vi.stubGlobal(
      'confirm',
      vi.fn(() => true),
    );
    const fixture = await createPage();
    units.delete.mockRejectedValue(new UnitInUseError(28));

    button(fixture, 'Supprimer BM300-1905-061').click();
    await fixture.whenStable();

    const [message] = TestBed.inject(ToastService)
      .toasts()
      .map((toast) => toast.message);
    expect(message).toContain('historique de maintenance');
  });
});
