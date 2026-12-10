import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { SQL_DATABASE_CONFIG, SqlDatabase } from './sql-database';

describe('public/db/dump.sql', () => {
  let db: SqlDatabase;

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
    db = TestBed.inject(SqlDatabase);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('creates every table of the schema and seeds each of them', async () => {
    const tables = await db.query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    );

    expect(tables.length).toBe(24);
    for (const { name } of tables) {
      const [{ total }] = await db.query<{ total: number }>(
        `SELECT COUNT(*) AS total FROM ${name}`,
      );
      expect(total, `table ${name} is empty`).toBeGreaterThan(0);
    }
  });

  it('has no row pointing to a missing parent', async () => {
    expect(await db.query('PRAGMA foreign_key_check')).toEqual([]);
  });
});
