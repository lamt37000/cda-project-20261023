import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { ActivityInput } from '../../../models/activity.models';
import { SQL_DATABASE_CONFIG, SqlDatabase } from '../sql/sql-database';
import { ActivitySqlService } from './activity-sql.service';

const FREE: ActivityInput = {
  personId: 1,
  sessionId: null,
  date: '2026-11-20',
  durationMinutes: 40,
  effort: 5,
  equipmentId: null,
  heartRate: 130,
  caloriesBurned: 350,
};

describe('ActivitySqlService', () => {
  let service: ActivitySqlService;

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
    service = TestBed.inject(ActivitySqlService);
    await TestBed.inject(SqlDatabase).run(
      `INSERT INTO sessions (id, course_id, room_id, professor_id, start_datetime, end_datetime,
                             capacity, cancelled_at, created_at)
       VALUES (901, 4, 2, 2, '2020-01-06 10:00:00', '2020-01-06 10:45:00', 12, NULL, '2020-01-01'),
              (902, 4, 2, 2, '2099-01-06 10:00:00', '2099-01-06 11:00:00', 12, NULL, '2020-01-01'),
              (903, 4, 2, 2, '2020-01-07 10:00:00', '2020-01-07 11:00:00', 12, '2020-01-02', '2020-01-01'),
              (904, 4, 2, 2, '2020-01-08 10:00:00', '2020-01-08 11:00:00', 12, NULL, '2020-01-01')`,
    );
    await TestBed.inject(SqlDatabase).run(
      `INSERT INTO bookings (person_id, session_id, status_id, cancellation_date, created_at)
       VALUES (1, 901, 1, NULL, '2020-01-01'), (1, 902, 1, NULL, '2020-01-01'),
              (1, 903, 1, NULL, '2020-01-01'), (1, 904, 4, '2020-01-02', '2020-01-01')`,
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the activities of a person with their effort', async () => {
    const activities = await service.getByPersonId(1);

    expect(activities).toHaveLength(9);
    expect(activities.find((activity) => activity.id === 1)).toEqual({
      id: 1,
      personId: 1,
      sessionId: 1,
      kind: 'BOOKED',
      title: 'Cross training',
      date: '2026-10-30T09:00:00',
      durationMinutes: 60,
      effort: 4,
      equipmentId: 3,
      heartRate: null,
      caloriesBurned: null,
    });
    expect(await service.getByPersonId(999)).toEqual([]);
  });

  it('records a free training', async () => {
    await service.create(FREE);

    expect(await service.getByPersonId(1)).toContainEqual({
      ...FREE,
      id: expect.any(Number),
      kind: 'FREE',
      title: 'Entraînement libre',
      date: '2026-11-20T00:00:00',
    });
  });

  it('only proposes past booked sessions that are not cancelled nor recorded', async () => {
    const { sessions } = await service.getFormOptions(1);
    const ids = sessions.map((session) => session.id);

    expect(sessions).toContainEqual({
      id: 901,
      title: 'Yoga',
      start: '2020-01-06T10:00:00',
      durationMinutes: 45,
    });
    [1, 902, 903, 904].forEach((id) => expect(ids).not.toContain(id));
  });

  it('records a session once, and only for a person who booked it', async () => {
    const booked = { ...FREE, sessionId: 901 };
    await service.create(booked);

    await expect(service.create(booked)).rejects.toThrow('Session 901 cannot be recorded');
    await expect(service.create({ ...booked, personId: 4 })).rejects.toThrow();
  });
});
