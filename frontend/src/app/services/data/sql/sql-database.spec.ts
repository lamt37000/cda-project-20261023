import { TestBed } from '@angular/core/testing';
import { SQL_DATABASE_CONFIG, SqlDatabase } from './sql-database';

const DUMP = `
  CREATE TABLE items (id INTEGER PRIMARY KEY NOT NULL, name VARCHAR(20) NOT NULL);
  INSERT INTO items (id, name) VALUES (1, 'one'), (2, 'two');
`;

/** sql.js reads the wasm file from disk under Vitest (Node); only the dump goes through fetch. */
const WASM_PATH = 'node_modules/sql.js/dist/sql-wasm.wasm';

function stubFetch(dump: string, status = 200): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(dump, { status })),
  );
}

describe('SqlDatabase', () => {
  beforeEach(() => {
    stubFetch(DUMP);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SQL_DATABASE_CONFIG,
          useValue: { wasmUrl: WASM_PATH, dumpUrl: 'dump.sql' },
        },
      ],
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('builds the database from the dump and queries it', async () => {
    const db = TestBed.inject(SqlDatabase);

    expect(await db.query('SELECT id, name FROM items ORDER BY id')).toEqual([
      { id: 1, name: 'one' },
      { id: 2, name: 'two' },
    ]);
  });

  it('binds parameters instead of concatenating them', async () => {
    const db = TestBed.inject(SqlDatabase);

    expect(await db.query('SELECT id FROM items WHERE name = ?', ["x' OR '1'='1"])).toEqual([]);
    expect(await db.query('SELECT id FROM items WHERE name = ?', ['two'])).toEqual([{ id: 2 }]);
  });

  it('returns the number of rows changed by a statement', async () => {
    const db = TestBed.inject(SqlDatabase);

    expect(await db.run('DELETE FROM items WHERE id = ?', [1])).toBe(1);
    expect(await db.run('DELETE FROM items WHERE id = ?', [99])).toBe(0);
  });

  it('commits a transaction when the work resolves', async () => {
    const db = TestBed.inject(SqlDatabase);

    await db.transaction(async () => {
      await db.run('DELETE FROM items WHERE id = ?', [1]);
    });

    expect(await db.query('SELECT id FROM items')).toEqual([{ id: 2 }]);
  });

  it('rolls a transaction back when the work rejects', async () => {
    const db = TestBed.inject(SqlDatabase);

    await expect(
      db.transaction(async () => {
        await db.run('DELETE FROM items');
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    expect((await db.query('SELECT id FROM items')).length).toBe(2);
  });

  it('loads the dump only once', async () => {
    const db = TestBed.inject(SqlDatabase);

    await db.query('SELECT 1');
    await db.query('SELECT 1');

    const dumpCalls = vi.mocked(fetch).mock.calls.filter(([url]) => String(url) === 'dump.sql');
    expect(dumpCalls.length).toBe(1);
  });

  it('rejects when the dump cannot be loaded', async () => {
    stubFetch('', 404);

    await expect(TestBed.inject(SqlDatabase).query('SELECT 1')).rejects.toThrow('404');
  });
});
