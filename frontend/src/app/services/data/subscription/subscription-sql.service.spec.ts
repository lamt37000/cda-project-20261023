import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { SQL_DATABASE_CONFIG } from '../sql/sql-database';
import { SubscriptionSqlService } from './subscription-sql.service';
import { DuplicateSubscriptionCodeError } from './subscription.service';

const NEW_SUBSCRIPTION = {
  code: 'ABO-6M',
  name: 'Semestriel',
  description: 'Six mois.',
  durationDays: 180,
  price: 99.5,
  isActive: true,
};

describe('SubscriptionSqlService', () => {
  let service: SubscriptionSqlService;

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
    service = TestBed.inject(SubscriptionSqlService);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the subscriptions of the dump sorted by duration', async () => {
    const page = await service.search({ page: 1, pageSize: 10 });

    expect(page.total).toBe(3);
    expect(page.items.map((s) => s.code)).toEqual(['ABO-Mois', 'ABO-3M', 'ABO-1AN']);
    expect(page.items[0]).toEqual({
      id: 1,
      code: 'ABO-Mois',
      name: 'Mensuel',
      description: 'Séances collectives incluses.',
      durationDays: 30,
      price: 30,
      isActive: true,
    });
  });

  it('returns one page at a time', async () => {
    const page = await service.search({ page: 2, pageSize: 2 });

    expect(page.total).toBe(3);
    expect(page.items.map((s) => s.code)).toEqual(['ABO-1AN']);
  });

  it('lists only the active subscriptions when asked', async () => {
    await service.update(2, { isActive: false });

    const page = await service.search({ page: 1, pageSize: 10, activeOnly: true });

    expect(page.total).toBe(2);
    expect(page.items.map((s) => s.code)).toEqual(['ABO-Mois', 'ABO-1AN']);
  });

  it('returns undefined for an unknown id', async () => {
    expect(await service.getById(999)).toBeUndefined();
  });

  it('creates a subscription', async () => {
    const created = await service.create(NEW_SUBSCRIPTION);

    expect(created).toEqual({ id: expect.any(Number), ...NEW_SUBSCRIPTION });
    expect(await service.getById(created.id)).toEqual(created);
    expect((await service.search({ page: 1, pageSize: 10 })).total).toBe(4);
  });

  it.each(['ABO-3M', 'abo-3m'])('refuses the code %s already used', async (code) => {
    await expect(service.create({ ...NEW_SUBSCRIPTION, code })).rejects.toBeInstanceOf(
      DuplicateSubscriptionCodeError,
    );
    expect((await service.search({ page: 1, pageSize: 10 })).total).toBe(3);
  });

  it('refuses to give a subscription the code of another one', async () => {
    await expect(service.update(1, { code: 'Abo-1an' })).rejects.toBeInstanceOf(
      DuplicateSubscriptionCodeError,
    );
    expect((await service.getById(1))?.code).toBe('ABO-Mois');
  });

  it('lets a subscription keep its own code', async () => {
    const updated = await service.update(1, { code: 'ABO-MOIS' });

    expect(updated.code).toBe('ABO-MOIS');
  });

  it('rejects the update of an unknown subscription without writing', async () => {
    await expect(service.update(999, { name: 'Fantôme' })).rejects.toThrow();
    expect((await service.search({ page: 1, pageSize: 10 })).total).toBe(3);
  });

  it('updates only the given fields', async () => {
    const updated = await service.update(2, { price: 85, isActive: false });

    expect(updated).toEqual({
      id: 2,
      code: 'ABO-3M',
      name: 'Trimestriel',
      description: 'Séances collectives incluses, sur trois mois.',
      durationDays: 90,
      price: 85,
      isActive: false,
    });
  });

  it('clears the description when it is emptied', async () => {
    const updated = await service.update(1, { description: '' });

    expect(updated.description).toBe('');
    expect(updated.name).toBe('Mensuel');
  });
});
