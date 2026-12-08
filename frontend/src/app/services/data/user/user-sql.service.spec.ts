import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { SQL_DATABASE_CONFIG, SqlDatabase } from '../sql/sql-database';
import { UserSqlService } from './user-sql.service';

describe('UserSqlService', () => {
  let service: UserSqlService;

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
    service = TestBed.inject(UserSqlService);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists every person with the name of their security role', async () => {
    const users = await service.getAll();
    const persons = await TestBed.inject(SqlDatabase).query<{ total: number }>(
      'SELECT COUNT(*) AS total FROM persons',
    );

    expect(users.length).toBe(persons[0].total);
    expect(users.find((user) => user.id === 1)).toEqual({
      id: 1,
      lastName: 'Dupont',
      firstName: 'Jean',
      email: 'jean.dupont@mail.fr',
      role: 'Adhérent',
      personActive: true,
      userActive: true,
    });
  });

  it('sorts by last name then first name', async () => {
    const names = (await service.getAll()).map((u) => `${u.lastName} ${u.firstName}`);

    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'fr')));
  });

  it('reads the inactive flags from persons and users', async () => {
    const leroy = await service.getById(5);

    expect(leroy).toMatchObject({ personActive: false, userActive: false });
  });

  it('keeps a person without account, without role', async () => {
    await TestBed.inject(SqlDatabase).run(
      `INSERT INTO persons (id, last_name, first_name, email, is_active, created_at)
       VALUES (99, 'Sans', 'Compte', 'sans.compte@mail.fr', 1, '2026-01-01 00:00:00')`,
    );

    expect(await service.getById(99)).toMatchObject({ role: null, userActive: null });
  });

  it('resolves undefined when no person matches', async () => {
    expect(await service.getById(12345)).toBeUndefined();
  });

  it('does not modify any row', async () => {
    const db = TestBed.inject(SqlDatabase);
    const count = async (): Promise<number> =>
      (await db.query<{ total: number }>('SELECT COUNT(*) AS total FROM persons'))[0].total;
    const before = await count();

    await service.getAll();

    expect(await count()).toBe(before);
  });
});
