import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { SQL_DATABASE_CONFIG, SqlDatabase } from '../sql/sql-database';
import { UserSqlService } from './user-sql.service';

const EMPTY_ADDRESS = {
  line2: '',
  line3: '',
  line4: '',
  line5: '',
  postalCode: '',
  city: '',
  country: '',
};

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

  it('getAll does not modify any row', async () => {
    const db = TestBed.inject(SqlDatabase);
    const count = async (): Promise<number> =>
      (await db.query<{ total: number }>('SELECT COUNT(*) AS total FROM persons'))[0].total;
    const before = await count();

    await service.getAll();

    expect(await count()).toBe(before);
  });

  describe('getTitles', () => {
    it('lists the titles', async () => {
      expect(await service.getTitles()).toEqual([
        { id: 1, label: 'M.' },
        { id: 2, label: 'Mme' },
      ]);
    });
  });

  describe('getById', () => {
    it('returns the title, the birth date and the addresses', async () => {
      const user = await service.getById(1);

      expect(user).toMatchObject({ titleId: 1, birthDate: '1990-05-14' });
      expect(user?.addresses.map((a) => a.type)).toEqual(['MAIN', 'BILLING']);
      expect(user?.addresses[0]).toMatchObject({
        line4: '12 rue du Sport',
        city: 'Lyon',
        line2: '',
      });
    });

    it('returns an empty list for a person without address', async () => {
      expect((await service.getById(4))?.addresses).toEqual([]);
    });
  });

  describe('create', () => {
    const NEW_USER = {
      lastName: 'Nouveau',
      firstName: 'Membre',
      email: 'nouveau.membre@mail.fr',
      role: 'Adhérent',
      personActive: true,
      userActive: true,
      titleId: 2,
      birthDate: '1995-04-02',
      addresses: [
        {
          ...EMPTY_ADDRESS,
          type: 'MAIN' as const,
          line4: '3 rue Neuve',
          postalCode: '37000',
          city: 'Tours',
        },
        { ...EMPTY_ADDRESS, type: 'BILLING' as const },
      ],
    };

    it('inserts the person, the account, the role and the filled addresses', async () => {
      const created = await service.create(NEW_USER);

      expect(created).toEqual({
        ...NEW_USER,
        phone: null,
        addresses: [NEW_USER.addresses[0]],
        id: expect.any(Number),
      });
      expect(await service.getById(created.id)).toEqual(created);
    });

    it('accepts a person without title, birth date or address', async () => {
      const created = await service.create({
        ...NEW_USER,
        titleId: null,
        birthDate: null,
        addresses: [],
      });

      expect(created).toMatchObject({ titleId: null, birthDate: null, addresses: [] });
    });

    it('creates the account without role when none is given', async () => {
      const created = await service.create({ ...NEW_USER, role: null });

      expect(created).toMatchObject({ role: null, userActive: true });
    });

    it('rolls everything back on an unknown role', async () => {
      await expect(service.create({ ...NEW_USER, role: 'Inconnu' })).rejects.toThrow();

      const rows = await TestBed.inject(SqlDatabase).query(
        'SELECT id FROM persons WHERE email = ?',
        [NEW_USER.email],
      );
      expect(rows).toEqual([]);
    });

    it('rejects a duplicate email', async () => {
      await expect(service.create({ ...NEW_USER, email: 'jean.dupont@mail.fr' })).rejects.toThrow();
    });
  });

  describe('update', () => {
    it('changes only the given fields', async () => {
      const before = await service.getById(1);

      const updated = await service.update(1, { firstName: 'Jeanne' });

      expect(updated).toEqual({ ...before, firstName: 'Jeanne' });
    });

    it('changes the account state and the role', async () => {
      const updated = await service.update(1, { userActive: false, role: 'Patron' });

      expect(updated).toMatchObject({ userActive: false, role: 'Patron' });
    });

    it('replaces the addresses and drops the empty ones', async () => {
      const updated = await service.update(1, {
        addresses: [
          { ...EMPTY_ADDRESS, type: 'MAIN', line4: '1 rue Neuve', city: 'Tours' },
          { ...EMPTY_ADDRESS, type: 'BILLING' },
        ],
      });

      expect(updated.addresses).toEqual([
        { ...EMPTY_ADDRESS, type: 'MAIN', line4: '1 rue Neuve', city: 'Tours' },
      ]);
    });

    it('clears the title and the birth date when null, keeps them when absent', async () => {
      const cleared = await service.update(1, { titleId: null, birthDate: null });
      const kept = await service.update(1, { firstName: 'Jeanne' });

      expect(cleared).toMatchObject({ titleId: null, birthDate: null });
      expect(kept).toMatchObject({ titleId: null, birthDate: null });
    });

    it('rejects an unknown user', async () => {
      await expect(service.update(12345, { lastName: 'X' })).rejects.toThrow();
    });

    it('rejects an account change on a person without account', async () => {
      await TestBed.inject(SqlDatabase).run(
        `INSERT INTO persons (id, last_name, first_name, email, is_active, created_at)
         VALUES (99, 'Sans', 'Compte', 'sans.compte@mail.fr', 1, '2026-01-01 00:00:00')`,
      );

      await expect(service.update(99, { role: 'Patron' })).rejects.toThrow();
    });
  });

  describe('search', () => {
    const ALL = { page: 1, pageSize: 100 };

    it('pages the list sorted by name and counts every match', async () => {
      const total = (await service.getAll()).length;

      const first = await service.search({ page: 1, pageSize: 10 });
      const second = await service.search({ page: 2, pageSize: 10 });

      expect(first.total).toBe(total);
      expect(first.items.length).toBe(10);
      expect(second.items.length).toBe(10);
      expect(first.items.map((u) => u.id)).not.toContain(second.items[0].id);
      const names = [...first.items, ...second.items].map((u) => u.lastName);
      expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    });

    it('returns the remaining items on the last page', async () => {
      const total = (await service.getAll()).length;

      const last = await service.search({ page: 4, pageSize: 10 });

      expect(last.items.length).toBe(total - 30);
      expect(last.total).toBe(total);
    });

    it('finds users by name or email, whatever the case', async () => {
      const byName = await service.search({ ...ALL, query: 'DUPONT' });
      const byEmail = await service.search({ ...ALL, query: 'jean.dupont@' });

      expect(byName.items.map((u) => u.id)).toEqual([1]);
      expect(byEmail.items.map((u) => u.id)).toEqual([1]);
    });

    it('filters by role and counts only those users', async () => {
      const coaches = await service.search({ ...ALL, role: 'Coach' });

      expect(coaches.total).toBe(coaches.items.length);
      expect(coaches.total).toBeGreaterThan(0);
      expect(coaches.items.every((u) => u.role === 'Coach')).toBe(true);
    });

    it('combines the text and the role filters', async () => {
      const result = await service.search({ ...ALL, query: 'martin', role: 'Coach' });
      const none = await service.search({ ...ALL, query: 'martin', role: 'Patron' });

      expect(result.items.map((u) => u.lastName)).toEqual(['Martin']);
      expect(none.total).toBe(0);
    });

    it('pages the filtered list', async () => {
      const coaches = await service.search({ ...ALL, role: 'Coach' });

      const page = await service.search({ page: 2, pageSize: 2, role: 'Coach' });

      expect(page.total).toBe(coaches.total);
      expect(page.items.map((u) => u.id)).toEqual(coaches.items.slice(2, 4).map((u) => u.id));
    });
  });

  describe('getRoles', () => {
    it('lists the role names', async () => {
      expect(await service.getRoles()).toEqual([
        'Patron',
        'Manager',
        'Administrateur',
        'Coach',
        'Adhérent',
      ]);
    });
  });

  describe('personal information (US #32)', () => {
    const count = async (sql: string, params: (string | number)[] = []) =>
      (await TestBed.inject(SqlDatabase).query<{ n: number }>(sql, params))[0].n;

    it('saves the phone, the country and updated_at, never the id', async () => {
      const updated = await service.update(1, {
        phone: '0611223344',
        addresses: [{ ...EMPTY_ADDRESS, type: 'MAIN', country: 'Belgique' }],
      });

      expect(updated.id).toBe(1);
      expect(updated.phone).toBe('0611223344');
      expect(updated.addresses).toEqual([{ ...EMPTY_ADDRESS, type: 'MAIN', country: 'Belgique' }]);
      expect(
        await count('SELECT COUNT(*) AS n FROM persons WHERE id = 1 AND updated_at IS NOT NULL'),
      ).toBe(1);
    });

    it('refuses an e-mail used by another person, whatever its case', async () => {
      await expect(service.update(2, { email: 'Jean.Dupont@MAIL.fr' })).rejects.toThrow(
        'EMAIL_TAKEN',
      );
      await expect(service.update(1, { email: 'Jean.Dupont@MAIL.fr' })).resolves.toBeDefined();
    });

    it('lists the subscriptions of the person', async () => {
      expect(await service.getSubscriptions(1)).toEqual([
        {
          id: 1,
          name: expect.any(String),
          startDate: '2026-11-01',
          endDate: '2026-12-01',
          status: 'ACTIVE',
        },
      ]);
    });

    it('terminates a subscription and keeps its payments', async () => {
      const payments = await count('SELECT COUNT(*) AS n FROM payments');

      await service.terminateSubscription(1, 1, '2026-11-20');

      expect(await service.getSubscriptions(1)).toEqual([
        expect.objectContaining({ id: 1, status: 'CANCELLED', endDate: '2026-11-20' }),
      ]);
      expect(await count('SELECT COUNT(*) AS n FROM payments')).toBe(payments);
    });

    it('refuses the subscription of another person', async () => {
      await expect(service.terminateSubscription(2, 1, '2026-11-20')).rejects.toThrow();
      expect(await service.getSubscriptions(1)).toEqual([
        expect.objectContaining({ status: 'ACTIVE' }),
      ]);
    });

    it('refuses an expired subscription or a date outside the subscription', async () => {
      await expect(service.terminateSubscription(5, 3, '2026-08-01')).rejects.toThrow();
      await expect(service.terminateSubscription(1, 1, '2027-01-01')).rejects.toThrow();
      await expect(service.terminateSubscription(1, 1, '2026-10-01')).rejects.toThrow();
    });
  });
});
