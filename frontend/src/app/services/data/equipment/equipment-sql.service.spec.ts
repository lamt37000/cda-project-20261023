import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { EquipmentInput } from '../../../models/equipment.models';
import { SQL_DATABASE_CONFIG } from '../sql/sql-database';
import { EquipmentSqlService } from './equipment-sql.service';
import { DuplicateEquipmentCodeError, EquipmentInUseError } from './equipment.service';

const NEW_EQUIPMENT: EquipmentInput = {
  code: 'MAT-07',
  name: 'Vélo elliptique',
  description: '',
  reference: 'VE-100',
  type: 'CARDIO',
};

describe('EquipmentSqlService', () => {
  let service: EquipmentSqlService;

  /** Codes of the first page of equipment matching `query`. */
  async function codes(query?: string): Promise<string[]> {
    const page = await service.search({ query, page: 1, pageSize: 20 });
    return page.items.map((equipment) => equipment.code);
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
    service = TestBed.inject(EquipmentSqlService);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the equipment of the dump sorted by code, with its units counted by state', async () => {
    const page = await service.search({ page: 1, pageSize: 10 });

    expect(page.total).toBe(6);
    expect(page.items.map((e) => e.code)).toEqual([
      'MAT-01',
      'MAT-02',
      'MAT-03',
      'MAT-04',
      'MAT-05',
      'MAT-06',
    ]);
    expect(page.items[5]).toEqual({
      id: 6,
      code: 'MAT-06',
      name: 'Banc de musculation',
      description: 'Banc réglable.',
      reference: 'BM-300',
      type: 'STRENGTH',
      quantity: 4,
      statusCounts: { GOOD: 3, TO_REPAIR: 0, BROKEN: 1 },
    });
    // One rope (MAT-04) is to repair.
    expect(page.items[3].statusCounts).toEqual({ GOOD: 4, TO_REPAIR: 1, BROKEN: 0 });
  });

  it('counts 0 units for a new equipment', async () => {
    await service.create(NEW_EQUIPMENT);

    const page = await service.search({ query: 'MAT-07', page: 1, pageSize: 10 });
    expect(page.items[0].quantity).toBe(0);
    expect(page.items[0].statusCounts).toEqual({ GOOD: 0, TO_REPAIR: 0, BROKEN: 0 });
  });

  it('returns one page at a time', async () => {
    const page = await service.search({ page: 2, pageSize: 4 });

    expect(page.total).toBe(6);
    expect(page.items.map((e) => e.code)).toEqual(['MAT-05', 'MAT-06']);
  });

  it('finds the equipment by code, name, reference or serial number of a unit', async () => {
    expect(await codes('mat-03')).toEqual(['MAT-03']);
    expect(await codes('tapis')).toEqual(['MAT-01', 'MAT-05']);
    expect(await codes('RM-450')).toEqual(['MAT-02']);
    expect(await codes('bm300-1905-061')).toEqual(['MAT-06']);
    expect(await codes('   ')).toHaveLength(6);
  });

  it('creates an equipment and stores empty texts as empty', async () => {
    const created = await service.create(NEW_EQUIPMENT);

    expect(created).toEqual({ ...NEW_EQUIPMENT, id: 7 });
    expect(await service.getById(7)).toEqual(created);
  });

  it('refuses a code already used, case ignored', async () => {
    await expect(service.create({ ...NEW_EQUIPMENT, code: 'mat-01' })).rejects.toBeInstanceOf(
      DuplicateEquipmentCodeError,
    );
    await expect(service.update(2, { ...NEW_EQUIPMENT, code: 'MAT-01' })).rejects.toBeInstanceOf(
      DuplicateEquipmentCodeError,
    );
  });

  it('updates every field, type included', async () => {
    const updated = await service.update(6, {
      ...NEW_EQUIPMENT,
      code: 'MAT-06',
      type: 'ACCESSORY',
    });

    expect(updated).toEqual({ ...NEW_EQUIPMENT, id: 6, code: 'MAT-06', type: 'ACCESSORY' });
  });

  it('deletes an equipment that nothing uses', async () => {
    const created = await service.create(NEW_EQUIPMENT);

    await service.delete(created.id);

    expect(await service.getById(created.id)).toBeUndefined();
  });

  it('refuses to delete an equipment that has units', async () => {
    await expect(service.delete(6)).rejects.toBeInstanceOf(EquipmentInUseError);
    expect(await service.getById(6)).toBeDefined();
  });
});
