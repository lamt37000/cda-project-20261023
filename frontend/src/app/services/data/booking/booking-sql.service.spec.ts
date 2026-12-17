import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { SQL_DATABASE_CONFIG, SqlDatabase } from '../sql/sql-database';
import { BookingSqlService } from './booking-sql.service';

describe('BookingSqlService', () => {
  let service: BookingSqlService;
  let database: SqlDatabase;

  beforeEach(async () => {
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
    service = TestBed.inject(BookingSqlService);
    database = TestBed.inject(SqlDatabase);

    // Own rows: the dates of the dump change to keep the demo up to date.
    // Session 998 (Yoga, Salle 2, Sophie Martin) and session 999 one day later.
    await database.run(
      `INSERT INTO sessions (id, course_id, room_id, professor_id, start_datetime, end_datetime,
                             capacity, cancelled_at, created_at)
       VALUES (998, 4, 2, 2, '2030-12-11 12:30:00', '2030-12-11 13:30:00', 12, NULL,
               '2030-12-01 00:00:00'),
              (999, 4, 2, 2, '2030-12-12 10:00:00', '2030-12-12 11:00:00', 12, NULL,
               '2030-12-01 00:00:00')`,
    );
    // Person 4 waits first on session 998, then person 1; person 1 cancelled session 999.
    await database.run(
      `INSERT INTO bookings (id, person_id, session_id, status_id, cancellation_date, created_at)
       VALUES (990, 4, 998, 3, NULL, '2030-12-02 10:00:00'),
              (991, 1, 998, 3, NULL, '2030-12-02 11:00:00'),
              (992, 1, 999, 4, '2030-12-03 09:00:00', '2030-12-02 12:00:00')`,
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the bookings of a member with the session details and the waiting rank', async () => {
    const bookings = await service.getByPersonId(1);

    expect(bookings.find((booking) => booking.id === 991)).toEqual({
      id: 991,
      sessionId: 998,
      start: '2030-12-11T12:30:00',
      courseTitle: 'Yoga',
      room: 'Salle 2',
      coach: 'Sophie M.',
      status: 'WAITING_LIST',
      waitingRank: 2,
    });
  });

  it('gives no waiting rank to a confirmed booking', async () => {
    const bookings = await service.getByPersonId(1);

    const confirmed = bookings.filter((booking) => booking.status === 'CONFIRMED');
    expect(confirmed.length).toBeGreaterThan(0);
    expect(confirmed.every((booking) => booking.waitingRank === null)).toBe(true);
  });

  it('leaves out cancelled bookings and the bookings of other members', async () => {
    const bookings = await service.getByPersonId(1);

    expect(bookings.some((booking) => booking.id === 992)).toBe(false);
    expect(bookings.some((booking) => booking.id === 990)).toBe(false);
  });

  it('sorts the bookings by session start', async () => {
    const starts = (await service.getByPersonId(1)).map((booking) => booking.start);

    expect(starts).toEqual([...starts].sort());
  });

  it('returns an empty list for a member without bookings', async () => {
    expect(await service.getByPersonId(9999)).toEqual([]);
  });

  it('cancels a booking of the member', async () => {
    await service.cancel(1, 991);

    const bookings = await service.getByPersonId(1);
    const [row] = await database.query<{ cancelled: string | null }>(
      'SELECT cancellation_date AS cancelled FROM bookings WHERE id = 991',
    );
    expect(bookings.some((booking) => booking.id === 991)).toBe(false);
    expect(row.cancelled).not.toBeNull();
  });

  it('refuses to cancel the booking of another member or an already cancelled one', async () => {
    await expect(service.cancel(1, 990)).rejects.toThrow();
    await expect(service.cancel(1, 992)).rejects.toThrow();
  });
});
