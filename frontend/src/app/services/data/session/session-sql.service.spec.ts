import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { SQL_DATABASE_CONFIG, SqlDatabase } from '../sql/sql-database';
import { SessionSqlService } from './session-sql.service';

describe('SessionSqlService', () => {
  let service: SessionSqlService;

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
    service = TestBed.inject(SessionSqlService);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists every session with its course and room names', async () => {
    const database = TestBed.inject(SqlDatabase);
    // Own row: the dates of the dump change to keep the demo up to date
    await database.run(
      `INSERT INTO sessions (id, course_id, room_id, professor_id, start_datetime, end_datetime,
                             capacity, status, created_at)
       VALUES (999, 4, 2, 2, '2026-11-09 12:30:00', '2026-11-09 13:15:00', 12, 'PLANNED',
               '2026-11-01 00:00:00')`,
    );

    const sessions = await service.getAll();
    const [{ total }] = await database.query<{ total: number }>(
      'SELECT COUNT(*) AS total FROM sessions',
    );

    expect(sessions.length).toBe(total);
    expect(sessions.find((session) => session.id === 999)).toEqual({
      id: 999,
      date: '2026-11-09',
      startAt: '2026-11-09T12:30:00',
      endAt: '2026-11-09T13:15:00',
      courseTitle: 'Yoga',
      room: 'Salle 2',
      duration: '45',
      status: 'PLANNED',
    });
  });

  it('sorts by start date', async () => {
    const starts = (await service.getAll()).map((session) => session.startAt);

    expect(starts).toEqual([...starts].sort());
  });

  it('gets a session by id, with ISO datetimes', async () => {
    const session = await service.getById(1);

    expect(session).toEqual({
      id: 1,
      courseId: 1,
      roomId: 1,
      professorId: 6,
      startDatetime: '2026-10-30T09:00:00',
      endDatetime: '2026-10-30T10:00:00',
      capacity: 12,
      status: 'DONE',
    });
    expect(await service.getById(-1)).toBeUndefined();
  });

  it('updates only the given fields and stores the datetimes in the dump format', async () => {
    const database = TestBed.inject(SqlDatabase);

    const session = await service.update(1, {
      startDatetime: '2026-10-30T11:15:00',
      endDatetime: '2026-10-30T12:15:00',
    });

    expect(session).toEqual({
      id: 1,
      courseId: 1,
      roomId: 1,
      professorId: 6,
      startDatetime: '2026-10-30T11:15:00',
      endDatetime: '2026-10-30T12:15:00',
      capacity: 12,
      status: 'DONE',
    });
    const [row] = await database.query<{ start: string; end: string }>(
      'SELECT start_datetime AS start, end_datetime AS end FROM sessions WHERE id = 1',
    );
    expect(row).toEqual({ start: '2026-10-30 11:15:00', end: '2026-10-30 12:15:00' });
  });

  it('fails to update an unknown session', async () => {
    await expect(service.update(-1, { status: 'CANCELLED' })).rejects.toThrow(
      'Session -1 not found',
    );
  });
});
