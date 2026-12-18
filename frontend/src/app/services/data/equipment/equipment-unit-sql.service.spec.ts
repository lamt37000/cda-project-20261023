import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { EquipmentUnitInput } from '../../../models/equipment.models';
import { SqlDatabase, SQL_DATABASE_CONFIG } from '../sql/sql-database';
import { EquipmentUnitSqlService } from './equipment-unit-sql.service';
import {
  BrokenUnitInRoomError,
  DuplicateSerialNumberError,
  UnitInUseError,
} from './equipment-unit.service';

/** The bench BM300-1904-112 (unit 25), in the « Salle principale » (room 3). */
const BENCH: EquipmentUnitInput = {
  serialNumber: 'BM300-1904-112',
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

  /** Rooms of the bench BM300-1904-112, oldest first: the history of `room_equipment`. */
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
      'BM300-1904-112',
      'BM300-1904-187',
      'BM300-1905-023',
      'BM300-1905-061',
    ]);
    expect(units[0]).toEqual({
      id: 25,
      equipmentId: 6,
      serialNumber: 'BM300-1904-112',
      status: 'GOOD',
      purchaseDate: '2022-05-12',
      roomId: 3,
      roomLabel: 'Salle principale',
    });
    // The broken bench left the room after its maintenance.
    expect(units[3]).toMatchObject({ status: 'BROKEN', roomId: null, roomLabel: null });
  });

  it('adds one unit per serial number typed', async () => {
    await service.createUnits({
      equipmentId: 6,
      serialNumbers: ['BM300-2207-401', 'BM300-2207-455'],
      status: 'GOOD',
      purchaseDate: null,
      roomId: 1,
    });

    const units = await service.getUnits(6);
    expect(units.slice(4)).toMatchObject([
      { serialNumber: 'BM300-2207-401', status: 'GOOD', purchaseDate: null, roomLabel: 'Salle 1' },
      { serialNumber: 'BM300-2207-455', status: 'GOOD', purchaseDate: null, roomLabel: 'Salle 1' },
    ]);
  });

  it('adds nothing when a serial number is already used, case ignored', async () => {
    const error = await service
      .createUnits({
        equipmentId: 6,
        serialNumbers: ['BM300-2207-401', 'tc24f81-0093'],
        status: 'GOOD',
        purchaseDate: null,
        roomId: null,
      })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(DuplicateSerialNumberError);
    expect((error as DuplicateSerialNumberError).serialNumber).toBe('tc24f81-0093');
    // The transaction is cancelled: the first number is not added either.
    expect(await serialNumbers(6)).not.toContain('BM300-2207-401');
  });

  it('refuses the same serial number twice in the list', async () => {
    await expect(
      service.createUnits({
        equipmentId: 6,
        serialNumbers: ['BM300-2207-401', 'bm300-2207-401'],
        status: 'GOOD',
        purchaseDate: null,
        roomId: null,
      }),
    ).rejects.toBeInstanceOf(DuplicateSerialNumberError);
  });

  it('refuses a serial number already used, case ignored', async () => {
    await expect(
      service.update(25, { ...BENCH, serialNumber: 'bm300-1904-187' }),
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

  it('saves serial numbers without the spaces around them', async () => {
    await service.createUnits({
      equipmentId: 6,
      serialNumbers: ['  BM300-2207-401  '],
      status: 'GOOD',
      purchaseDate: null,
      roomId: null,
    });
    await service.update(25, { ...BENCH, serialNumber: ' BM-1 ' });

    const saved = await serialNumbers(6);
    expect(saved).toContain('BM300-2207-401');
    expect(saved).toContain('BM-1');
  });

  it('refuses a serial number made only of spaces', async () => {
    await expect(service.update(25, { ...BENCH, serialNumber: '   ' })).rejects.toThrow();
    await expect(
      service.createUnits({
        equipmentId: 6,
        serialNumbers: ['BM300-2207-401', '   '],
        status: 'GOOD',
        purchaseDate: null,
        roomId: null,
      }),
    ).rejects.toThrow();

    // Nothing is saved.
    expect(await serialNumbers(6)).toContain('BM300-1904-112');
    expect(await serialNumbers(6)).not.toContain('BM300-2207-401');
  });

  it('changes the serial number and purchase date, not the state nor the room', async () => {
    // The broken bench BM300-1905-061 (28): its state changes only with a maintenance.
    await service.update(28, { serialNumber: 'BM-1', purchaseDate: null, roomId: null });

    const units = await service.getUnits(6);
    expect(units.find((unit) => unit.id === 28)).toMatchObject({
      serialNumber: 'BM-1',
      status: 'BROKEN',
      purchaseDate: null,
      roomId: null,
    });
  });

  it('refuses to put a « Hors service » unit in a room', async () => {
    // The broken bench BM300-1905-061 (28) is in no room.
    await expect(
      service.update(28, { serialNumber: 'BM300-1905-061', purchaseDate: null, roomId: 1 }),
    ).rejects.toBeInstanceOf(BrokenUnitInRoomError);

    const units = await service.getUnits(6);
    expect(units.find((unit) => unit.id === 28)?.roomId).toBeNull();
  });

  it('refuses to add « Hors service » units in a room, and adds nothing', async () => {
    await expect(
      service.createUnits({
        equipmentId: 6,
        serialNumbers: ['BM300-2207-401'],
        status: 'BROKEN',
        purchaseDate: null,
        roomId: 1,
      }),
    ).rejects.toBeInstanceOf(BrokenUnitInRoomError);

    expect(await serialNumbers(6)).not.toContain('BM300-2207-401');
  });

  it('takes a unit out of its room when no room is chosen', async () => {
    await service.update(25, { ...BENCH, roomId: null });

    const [bench] = await service.getUnits(6);
    expect(bench.roomId).toBeNull();
  });

  it('deletes a unit without maintenance, with its room history', async () => {
    await service.delete(25);

    expect(await serialNumbers(6)).not.toContain('BM300-1904-112');
    expect(await roomHistory()).toEqual([]);
  });

  it('refuses to delete a unit that has a maintenance history', async () => {
    // BM300-1905-061 (28) has been maintained.
    await expect(service.delete(28)).rejects.toBeInstanceOf(UnitInUseError);
  });
});
