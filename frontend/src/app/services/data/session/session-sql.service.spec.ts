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
    const sessions = await service.getAll();
    const [{ total }] = await TestBed.inject(SqlDatabase).query<{ total: number }>(
      'SELECT COUNT(*) AS total FROM sessions',
    );

    expect(sessions.length).toBe(total);
    expect(sessions.find((session) => session.id === 2)).toEqual({
      id: 2,
      date: '2026-11-09',
      startAt: '2026-11-09T12:30:00',
      endAt: '2026-11-09T13:30:00',
      courseTitle: 'Yoga',
      room: 'Salle 2',
      duration: '60',
      status: 'PLANNED',
    });
  });

  it('sorts by start date', async () => {
    const starts = (await service.getAll()).map((session) => session.startAt);

    expect(starts).toEqual([...starts].sort());
  });
});
