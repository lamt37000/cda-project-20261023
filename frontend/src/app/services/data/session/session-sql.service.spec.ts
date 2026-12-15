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

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** Statuses depend on the current time: fix it on Monday 9 November 2026, 13:00. */
  const freezeTime = (): void => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 9, 13) });
  };

  it('lists every session with its course and room names', async () => {
    freezeTime();
    const database = TestBed.inject(SqlDatabase);
    // Own row: the dates of the dump change to keep the demo up to date
    await database.run(
      `INSERT INTO sessions (id, course_id, room_id, professor_id, start_datetime, end_datetime,
                             capacity, cancelled_at, created_at)
       VALUES (999, 4, 2, 2, '2026-11-09 12:30:00', '2026-11-09 13:15:00', 12, NULL,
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

  it('computes the status from the cancellation and the end of each session', async () => {
    freezeTime();

    const statuses = new Map((await service.getAll()).map((s) => [s.id, s.status]));

    // Ended before "now", ends after "now", cancelled
    expect([statuses.get(1), statuses.get(23), statuses.get(22)]).toEqual([
      'DONE',
      'PLANNED',
      'CANCELLED',
    ]);
  });

  it('sorts by start date', async () => {
    const starts = (await service.getAll()).map((session) => session.startAt);

    expect(starts).toEqual([...starts].sort());
  });

  it('gets a session by id, with ISO datetimes and its status', async () => {
    freezeTime();

    expect(await service.getById(1)).toEqual({
      id: 1,
      courseId: 1,
      roomId: 1,
      professorId: 6,
      startDatetime: '2026-10-30T09:00:00',
      endDatetime: '2026-10-30T10:00:00',
      capacity: 12,
      cancelledAt: null,
      status: 'DONE',
    });
    expect(await service.getById(22)).toMatchObject({
      cancelledAt: '2026-12-14T16:00:00',
      status: 'CANCELLED',
    });
    expect(await service.getById(-1)).toBeUndefined();
  });

  it('updates only the given fields and stores the datetimes in the dump format', async () => {
    freezeTime();
    const database = TestBed.inject(SqlDatabase);

    const session = await service.update(1, {
      startDatetime: '2026-11-10T11:15:00',
      endDatetime: '2026-11-10T12:15:00',
    });

    expect(session).toEqual({
      id: 1,
      courseId: 1,
      roomId: 1,
      professorId: 6,
      startDatetime: '2026-11-10T11:15:00',
      endDatetime: '2026-11-10T12:15:00',
      capacity: 12,
      cancelledAt: null,
      // Moved after "now": planned again
      status: 'PLANNED',
    });
    const [row] = await database.query<{ start: string; end: string }>(
      'SELECT start_datetime AS start, end_datetime AS end FROM sessions WHERE id = 1',
    );
    expect(row).toEqual({ start: '2026-11-10 11:15:00', end: '2026-11-10 12:15:00' });
  });

  it('cancels a session, then restores it', async () => {
    freezeTime();

    const cancelled = await service.update(23, { cancelledAt: '2026-11-09T12:00:00' });
    expect(cancelled).toMatchObject({ cancelledAt: '2026-11-09T12:00:00', status: 'CANCELLED' });

    // Another change keeps the cancellation
    expect(await service.update(23, { capacity: 10 })).toMatchObject({ status: 'CANCELLED' });

    const restored = await service.update(23, { cancelledAt: null });
    expect(restored).toMatchObject({ cancelledAt: null, status: 'PLANNED', capacity: 10 });
  });

  it('fails to update an unknown session', async () => {
    await expect(service.update(-1, { capacity: 10 })).rejects.toThrow('Session -1 not found');
  });
});
