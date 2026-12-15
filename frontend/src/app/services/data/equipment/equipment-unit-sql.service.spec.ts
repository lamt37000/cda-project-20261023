import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { EquipmentUnitInput } from '../../../models/equipment.models';
import { SqlDatabase, SQL_DATABASE_CONFIG } from '../sql/sql-database';
import { EquipmentUnitSqlService } from './equipment-unit-sql.service';
import { DuplicateSerialNumberError, UnitInUseError } from './equipment-unit.service';

/** The bench BM-300-001 (unit 25), in the « Salle principale » (room 3). */
const BENCH: EquipmentUnitInput = {
  serialNumber: 'BM-300-001',
  status: 'GOOD',
  purchaseDate: '2022-05-12',
  roomId: 3,
};

describe('EquipmentUnitSqlService', () => {
  let service: EquipmentUnitSqlService;
  let database: SqlDatabase;

  /** Serial numbers of the units of the equipment. */
  async function serialNumbers(equipmentId: number): Promise<string[]> {
    const units = await service.getUnits(equipmentId);
    return units.map((unit) => unit.serialNumber);
  }

  /** Rooms of the bench BM-300-001, oldest first: the history of `room_equipment`. */
  function roomHistory() {
    return database.query<{ roomId: number; ended: number }>(
      `SELECT room_id AS roomId, end_date IS NOT NULL AS ended
         FROM room_equipment WHERE equipment_unit_id = 25 ORDER BY id`,
    );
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
    service = TestBed.inject(EquipmentUnitSqlService);
    database = TestBed.inject(SqlDatabase);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the active rooms sorted by label', async () => {
    expect(await service.getRooms()).toEqual([
      { id: 1, label: 'Salle 1' },
      { id: 2, label: 'Salle 2' },
      { id: 3, label: 'Salle principale' },
    ]);
  });

  it('lists the units of an equipment with their state and current room', async () => {
    const units = await service.getUnits(6);

    expect(units.map((unit) => unit.serialNumber)).toEqual([
      'BM-300-001',
      'BM-300-002',
      'BM-300-003',
      'BM-300-004',
    ]);
    expect(units[0]).toEqual({
      id: 25,
      equipmentId: 6,
      serialNumber: 'BM-300-001',
      status: 'GOOD',
      purchaseDate: '2022-05-12',
      roomId: 3,
      roomLabel: 'Salle principale',
    });
    // The broken bench left the room after its maintenance.
    expect(units[3]).toMatchObject({ status: 'BROKEN', roomId: null, roomLabel: null });
  });

  it('adds units with the serial numbers that follow the last one', async () => {
    await service.createUnits({
      equipmentId: 6,
      count: 2,
      status: 'GOOD',
      purchaseDate: null,
      roomId: 1,
    });

    const units = await service.getUnits(6);
    expect(units.slice(4)).toMatchObject([
      { serialNumber: 'BM-300-005', status: 'GOOD', purchaseDate: null, roomLabel: 'Salle 1' },
      { serialNumber: 'BM-300-006', status: 'GOOD', purchaseDate: null, roomLabel: 'Salle 1' },
    ]);
  });

  it('starts the serial numbers with the code of an equipment without reference', async () => {
    await database.run('UPDATE equipment SET reference = NULL WHERE id = 6');

    await service.createUnits({
      equipmentId: 6,
      count: 1,
      status: 'GOOD',
      purchaseDate: null,
      roomId: null,
    });

    expect(await serialNumbers(6)).toContain('MAT-06-005');
  });

  it('refuses a serial number already used, case ignored', async () => {
    await expect(
      service.update(25, { ...BENCH, serialNumber: 'bm-300-002' }),
    ).rejects.toBeInstanceOf(DuplicateSerialNumberError);
  });

  it('moves a unit to another room and keeps the history of its rooms', async () => {
    await service.update(25, { ...BENCH, roomId: 1 });

    const [bench] = await service.getUnits(6);
    expect(bench.roomLabel).toBe('Salle 1');
    expect(await roomHistory()).toEqual([
      { roomId: 3, ended: 1 },
      { roomId: 1, ended: 0 },
    ]);
  });

  it('keeps a unit set « Hors service » by hand in its room', async () => {
    await service.update(25, { ...BENCH, serialNumber: 'BM-1', status: 'BROKEN' });

    const units = await service.getUnits(6);
    expect(units.find((unit) => unit.id === 25)).toMatchObject({
      serialNumber: 'BM-1',
      status: 'BROKEN',
      roomLabel: 'Salle principale',
    });
    expect(await roomHistory()).toEqual([{ roomId: 3, ended: 0 }]);
  });

  it('takes a unit out of its room when no room is chosen', async () => {
    await service.update(25, { ...BENCH, roomId: null });

    const [bench] = await service.getUnits(6);
    expect(bench.roomId).toBeNull();
  });

  it('deletes a unit without maintenance, with its room history', async () => {
    await service.delete(25);

    expect(await serialNumbers(6)).not.toContain('BM-300-001');
    expect(await roomHistory()).toEqual([]);
  });

  it('refuses to delete a unit that has a maintenance history', async () => {
    // BM-300-004 (28) has been maintained.
    await expect(service.delete(28)).rejects.toBeInstanceOf(UnitInUseError);
  });
});
