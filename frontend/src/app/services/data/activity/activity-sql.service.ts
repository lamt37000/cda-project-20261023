import { inject, Service } from '@angular/core';
import { Activity, ActivityFormOptions, ActivityInput } from '../../../models/activity.models';
import { SqlDatabase } from '../sql/sql-database';
import { ActivityService } from './activity.service';

@Service()
export class ActivitySqlService extends ActivityService {
  private readonly database = inject(SqlDatabase);

  getByPersonId(personId: number): Promise<Activity[]> {
    return this.database.query<Activity>(
      `SELECT h.id, h.person_id AS personId, h.session_id AS sessionId,
              CASE WHEN h.session_id IS NULL THEN 'FREE' ELSE 'BOOKED' END AS kind,
              COALESCE(c.name, 'Entraînement libre') AS title,
              strftime('%Y-%m-%dT%H:%M:%S', h.activity_date) AS date,
              h.duration AS durationMinutes, h.effort, h.equipment_id AS equipmentId,
              h.heart_rate AS heartRate, h.calories_burned AS caloriesBurned
       FROM session_history h
       LEFT JOIN sessions s ON s.id = h.session_id
       LEFT JOIN courses c ON c.id = s.course_id
       WHERE h.person_id = ?
       ORDER BY h.activity_date DESC, h.id DESC`,
      [personId],
    );
  }

  async getFormOptions(personId: number): Promise<ActivityFormOptions> {
    const sessions = await this.database.query<ActivityFormOptions['sessions'][number]>(
      `SELECT s.id, c.name AS title,
              strftime('%Y-%m-%dT%H:%M:%S', s.start_datetime) AS start,
              (strftime('%s', s.end_datetime) - strftime('%s', s.start_datetime)) / 60
                AS durationMinutes
       FROM bookings b
       JOIN statuses st ON st.id = b.status_id
       JOIN sessions s ON s.id = b.session_id
       JOIN courses c ON c.id = s.course_id
       WHERE b.person_id = ? AND b.cancellation_date IS NULL AND st.code = 'CONFIRMED'
         AND s.cancelled_at IS NULL AND s.end_datetime <= datetime('now', 'localtime')
         AND NOT EXISTS (SELECT 1 FROM session_history h
                         WHERE h.session_id = s.id AND h.person_id = b.person_id)
       ORDER BY s.start_datetime DESC`,
      [personId],
    );
    const equipment = await this.database.query<ActivityFormOptions['equipment'][number]>(
      'SELECT id, name FROM equipment WHERE is_active = 1 ORDER BY name',
    );
    return { sessions, equipment };
  }

  async create(data: ActivityInput): Promise<void> {
    if (data.sessionId !== null) {
      const { sessions } = await this.getFormOptions(data.personId);
      if (!sessions.some((session) => session.id === data.sessionId)) {
        throw new Error(`Session ${data.sessionId} cannot be recorded`);
      }
    }
    await this.database.run(
      `INSERT INTO session_history (person_id, session_id, equipment_id, activity_date, duration,
                                    heart_rate, calories_burned, effort, created_at)
       VALUES (?, ?, ?, datetime(?), ?, ?, ?, ?, datetime('now'))`,
      [
        data.personId,
        data.sessionId,
        data.equipmentId,
        data.date,
        data.durationMinutes,
        data.heartRate,
        data.caloriesBurned,
        data.effort,
      ],
    );
  }
}
