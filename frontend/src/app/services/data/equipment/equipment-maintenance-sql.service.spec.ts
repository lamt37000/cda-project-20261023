import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { EquipmentMaintenanceInput } from '../../../models/equipment.models';
import { SQL_DATABASE_CONFIG } from '../sql/sql-database';
import { EquipmentMaintenanceSqlService } from './equipment-maintenance-sql.service';
import { EquipmentUnitSqlService } from './equipment-unit-sql.service';

/** A maintenance on the treadmill TC24F81-0093 (unit 1), in the « Salle principale ». */
const NEW_MAINTENANCE: EquipmentMaintenanceInput = {
  unitId: 1,
  date: '2026-12-15',
  description: 'Changement de la bande.',
  personId: 33,
  cost: null,
  statusAfter: 'GOOD',
};

describe('EquipmentMaintenanceSqlService', () => {
  let service: EquipmentMaintenanceSqlService;
  let units: EquipmentUnitSqlService;

  /** The treadmill TC24F81-0093 as the units service returns it. */
  async function treadmill() {
    const [unit] = await units.getUnits(1);
    return unit;
  }

  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(readFileSync('public/db/dump.sql', 'utf8'))),
    );
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SQL_DATABASE_CONFIG,
          useValue: { wasmUrl: 'node_modules/sql.js/dist/sql-wasm.wasm', dumpUrl: 'dump.sql' },
        },
      ],
    });
    service = TestBed.inject(EquipmentMaintenanceSqlService);
    units = TestBed.inject(EquipmentUnitSqlService);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the active repairers and breakdown workers only, with their status', async () => {
    const technicians = await service.getTechnicians();

    // Olivier Lambert (35) is inactive; the staff and the members have no such status.
    expect(technicians).toEqual([
      { id: 34, label: 'Karim André (Dépanneur)' },
      { id: 33, label: 'Nadia Faure (Réparateur)' },
      { id: 32, label: 'Bastien Roux (Réparateur)' },
    ]);
  });

  it('returns the history of a unit, most recent first', async () => {
    expect(await service.getHistory(1)).toEqual([
      {
        id: 1,
        date: '2026-06-15',
        description: 'Graissage de la bande et contrôle du moteur.',
        personId: 32,
        personName: 'Bastien Roux',
        cost: 120,
        statusAfter: 'GOOD',
      },
    ]);
    expect(await service.getHistory(2)).toEqual([]);
  });

  it('records a maintenance without cost', async () => {
    await service.create(NEW_MAINTENANCE);

    const [latest] = await service.getHistory(1);
    expect(latest).toEqual({
      id: 4,
      date: '2026-12-15',
      description: 'Changement de la bande.',
      personId: 33,
      personName: 'Nadia Faure',
      cost: null,
      statusAfter: 'GOOD',
    });
  });

  it('gives the state after the maintenance to the unit, which stays in its room', async () => {
    await service.create({ ...NEW_MAINTENANCE, statusAfter: 'TO_REPAIR' });

    expect(await treadmill()).toMatchObject({ status: 'TO_REPAIR', roomLabel: 'Salle principale' });
  });

  it('takes out of its room a unit still broken after the maintenance', async () => {
    await service.create({ ...NEW_MAINTENANCE, statusAfter: 'BROKEN' });

    expect(await treadmill()).toMatchObject({ status: 'BROKEN', roomId: null, roomLabel: null });
  });

  it('corrects a maintenance without changing the state of the unit', async () => {
    // Maintenance 2 left the rope CS01-77561 (unit 18) « À réparer ».
    await service.update(2, {
      date: '2026-10-03',
      personId: 32,
      cost: 15,
      description: 'Poignée cassée : pièce commandée chez le fabricant.',
    });

    expect(await service.getHistory(18)).toEqual([
      {
        id: 2,
        date: '2026-10-03',
        description: 'Poignée cassée : pièce commandée chez le fabricant.',
        personId: 32,
        personName: 'Bastien Roux',
        cost: 15,
        statusAfter: 'TO_REPAIR',
      },
    ]);
    const rope = (await units.getUnits(4)).find((unit) => unit.id === 18);
    expect(rope?.status).toBe('TO_REPAIR');
  });
});
