import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { PaymentSearch } from '../../../models/payment.models';
import { SQL_DATABASE_CONFIG } from '../sql/sql-database';
import { PaymentSqlService } from './payment-sql.service';

describe('PaymentSqlService', () => {
  let service: PaymentSqlService;

  /** Ids of the first page of payments matching the filters, most recent first. */
  async function ids(filters: Partial<PaymentSearch> = {}): Promise<number[]> {
    const page = await service.search({ order: 'newest', page: 1, pageSize: 10, ...filters });
    return page.items.map((payment) => payment.id);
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
    service = TestBed.inject(PaymentSqlService);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the most recent payments first, with the member and the subscription code', async () => {
    const page = await service.search({ order: 'newest', page: 1, pageSize: 10 });

    expect(page.total).toBe(5);
    expect(page.items.map((p) => p.id)).toEqual([4, 2, 1, 5, 3]);
    expect(page.items[0]).toEqual({
      id: 4,
      paymentDate: '2026-11-04',
      subscriptionCode: 'ABO-Mois',
      personId: 8,
      memberName: 'Alice Doe',
      amount: 30,
      status: 'PAID',
    });
  });

  it('lists the oldest payments first', async () => {
    expect(await ids({ order: 'oldest' })).toEqual([3, 5, 1, 2, 4]);
  });

  it('returns one page at a time', async () => {
    const page = await service.search({ order: 'newest', page: 2, pageSize: 2 });

    expect(page.total).toBe(5);
    expect(page.items.map((p) => p.id)).toEqual([1, 5]);
  });

  it('filters by status and counts only those payments', async () => {
    const page = await service.search({ order: 'newest', page: 1, pageSize: 10, status: 'PAID' });

    expect(page.items.map((p) => p.id)).toEqual([4, 1, 3]);
    expect(page.total).toBe(3);
  });

  it('filters by payment date', async () => {
    expect(await ids({ date: '2026-11-02' })).toEqual([2]);
  });

  it('finds a member by first and last name, in both orders and whatever the case', async () => {
    expect(await ids({ member: 'Alice Doe' })).toEqual([4]);
    expect(await ids({ member: 'doe michel' })).toEqual([2]);
    expect(await ids({ member: 'Doe' })).toEqual([4, 2]);
  });

  it('combines the filters', async () => {
    expect(await ids({ member: 'Doe', status: 'PENDING' })).toEqual([2]);
    expect(await ids({ member: 'Doe', status: 'FAILED' })).toEqual([]);
  });
});
