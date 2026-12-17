import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { SQL_DATABASE_CONFIG, SqlDatabase } from '../sql/sql-database';
import { SessionInput } from '../../../models/session.models';
import { SessionConflictError } from './session.service';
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

  it('lists only the sessions of the given coach, earliest first', async () => {
    const database = TestBed.inject(SqlDatabase);
    const expected = await database.query<{ id: number }>(
      'SELECT id FROM sessions WHERE professor_id = 2 ORDER BY start_datetime, id',
    );

    const sessions = await service.getByProfessor(2);

    expect(expected.length).toBeGreaterThan(0);
    expect(sessions.map((session) => session.id)).toEqual(expected.map(({ id }) => id));
    expect(sessions[0]).toEqual(
      expect.objectContaining({ courseTitle: expect.any(String), status: expect.any(String) }),
    );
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

  it('lists the active courses, rooms and coaches for the session form', async () => {
    const { courses, rooms, coaches } = await service.getFormOptions();

    // Pilates and the Salle Zen are inactive, Hugo Girard too
    expect(courses.map((course) => course.name)).toEqual([
      'Cross training',
      'Fitness Cardio',
      'Musculation',
      'Yoga',
      'Zumba',
    ]);
    expect(courses.find((course) => course.name === 'Yoga')).toEqual({
      id: 4,
      name: 'Yoga',
      durationMinutes: 60,
      maxCapacity: 12,
    });
    expect(rooms).toEqual([
      { id: 1, label: 'Salle 1', capacity: 12 },
      { id: 2, label: 'Salle 2', capacity: 15 },
      { id: 3, label: 'Salle principale', capacity: 30 },
    ]);
    expect(coaches).toContainEqual({ id: 2, name: 'Sophie Martin' });
    expect(coaches.map((coach) => coach.id)).not.toContain(13);
  });

  it('also lists the inactive course, room and coach of the edited session', async () => {
    // Pilates, the Salle Zen and Hugo Girard are inactive
    const { courses, rooms, coaches } = await service.getFormOptions({
      courseId: 6,
      roomId: 4,
      professorId: 13,
    });

    expect(courses.map((course) => course.name)).toContain('Pilates');
    expect(rooms.map((room) => room.label)).toContain('Salle Zen');
    expect(coaches).toContainEqual({ id: 13, name: 'Hugo Girard' });
    // The other inactive choices stay hidden
    expect(courses.length).toBe(6);
    expect(rooms.length).toBe(4);
  });

  describe('create', () => {
    /** On a day without sessions in the dump. */
    const YOGA: SessionInput = {
      courseId: 4,
      roomId: 2,
      professorId: 2,
      startDatetime: '2027-01-04T10:00:00',
      endDatetime: '2027-01-04T11:00:00',
      capacity: 12,
      cancelledAt: null,
    };

    it('creates a planned session and stores the datetimes in the dump format', async () => {
      freezeTime();
      const database = TestBed.inject(SqlDatabase);

      const session = await service.create(YOGA);

      expect(session).toEqual({ id: expect.any(Number), ...YOGA, status: 'PLANNED' });
      const [row] = await database.query<{ start: string; end: string }>(
        'SELECT start_datetime AS start, end_datetime AS end FROM sessions WHERE id = ?',
        [session.id],
      );
      expect(row).toEqual({ start: '2027-01-04 10:00:00', end: '2027-01-04 11:00:00' });
      expect((await service.getAll()).map((item) => item.id)).toContain(session.id);
    });

    it('refuses a session in a room already used at that time', async () => {
      await service.create(YOGA);

      // Another coach, overlapping by 30 minutes
      const overlapping = {
        ...YOGA,
        professorId: 6,
        startDatetime: '2027-01-04T10:30:00',
        endDatetime: '2027-01-04T11:30:00',
      };
      await expect(service.create(overlapping)).rejects.toEqual(new SessionConflictError('room'));
    });

    it('refuses a session when the coach already teaches at that time', async () => {
      await service.create(YOGA);

      await expect(service.create({ ...YOGA, roomId: 1 })).rejects.toEqual(
        new SessionConflictError('coach'),
      );
    });

    it('accepts back-to-back sessions and the time of a cancelled session', async () => {
      await service.create(YOGA);
      await service.create({
        ...YOGA,
        cancelledAt: '2026-12-01T09:00:00',
        roomId: 3,
        professorId: 7,
      });

      const next = {
        ...YOGA,
        startDatetime: '2027-01-04T11:00:00',
        endDatetime: '2027-01-04T12:00:00',
      };
      await expect(service.create(next)).resolves.toMatchObject({ roomId: 2 });
      await expect(service.create({ ...YOGA, roomId: 3, professorId: 7 })).resolves.toMatchObject({
        roomId: 3,
      });
    });
    it('refuses to move a session onto the time of another one in its room or with its coach', async () => {
      const first = await service.create(YOGA);
      const second = await service.create({
        ...YOGA,
        roomId: 3,
        professorId: 7,
        startDatetime: '2027-01-04T12:00:00',
        endDatetime: '2027-01-04T13:00:00',
      });
      const sameTime = { startDatetime: YOGA.startDatetime, endDatetime: YOGA.endDatetime };

      await expect(service.update(second.id, { ...sameTime, roomId: 2 })).rejects.toEqual(
        new SessionConflictError('room'),
      );
      await expect(service.update(second.id, { ...sameTime, professorId: 2 })).rejects.toEqual(
        new SessionConflictError('coach'),
      );
      // Nothing changed
      expect(await service.getById(second.id)).toMatchObject({ roomId: 3, professorId: 7 });
      // A session does not conflict with itself, nor with another room and coach
      await expect(
        service.update(first.id, { endDatetime: '2027-01-04T11:30:00' }),
      ).resolves.toMatchObject({ endDatetime: '2027-01-04T11:30:00' });
      await expect(service.update(second.id, sameTime)).resolves.toMatchObject(sameTime);
    });

    it('refuses to restore a cancelled session whose time was taken', async () => {
      const cancelled = await service.create({ ...YOGA, cancelledAt: '2026-12-01T09:00:00' });
      await service.create(YOGA);

      await expect(service.update(cancelled.id, { cancelledAt: null })).rejects.toEqual(
        new SessionConflictError('room'),
      );
      // Other changes of a cancelled session are not checked
      await expect(service.update(cancelled.id, { capacity: 8 })).resolves.toMatchObject({
        capacity: 8,
      });
    });
  });
});
