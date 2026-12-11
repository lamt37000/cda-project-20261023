import { inject, Service } from '@angular/core';
import { SqlValue } from 'sql.js';
import { Course, CourseInput, CourseSearch } from '../../../models/course.models';
import { Page } from '../../../models/page.models';
import { SqlDatabase } from '../sql/sql-database';
import { CourseInUseError, CourseService, DuplicateCourseCodeError } from './course.service';

/** A row of the `courses` table, as SQLite returns it. */
type CourseRow = {
  id: number;
  code: string;
  name: string;
  description: string | null;
  maxCapacity: number;
  durationMinutes: number;
  /** JSON array, e.g. `["Cardio","Rythme"]`. */
  tags: string | null;
  isActive: number;
};

const SELECT_COURSES = `
  SELECT id, code, name, description,
         max_capacity AS maxCapacity,
         duration_minutes AS durationMinutes,
         tags,
         is_active AS isActive
    FROM courses`;

@Service()
export class CourseSqlService extends CourseService {
  private readonly database = inject(SqlDatabase);

  async search({ query, tags, page, pageSize }: CourseSearch): Promise<Page<Course>> {
    const { where, params } = buildFilter(query, tags);
    const limit = Math.max(1, Math.floor(pageSize));
    const offset = (Math.max(1, Math.floor(page)) - 1) * limit;

    const [count] = await this.database.query<{ total: number }>(
      `SELECT COUNT(*) AS total FROM courses ${where}`,
      params,
    );
    const rows = await this.database.query<CourseRow>(
      `${SELECT_COURSES} ${where} ORDER BY name, id LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );
    return { items: rows.map(toCourse), total: count.total };
  }

  async getById(id: number): Promise<Course | undefined> {
    const [row] = await this.database.query<CourseRow>(`${SELECT_COURSES} WHERE id = ?`, [id]);
    return row && toCourse(row);
  }

  create(data: CourseInput): Promise<Course> {
    return this.database.transaction(async () => {
      await this.assertCodeAvailable(data.code);
      await this.database.run(
        `INSERT INTO courses
           (code, name, description, max_capacity, duration_minutes, tags, is_active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.code,
          data.name,
          data.description || null,
          data.maxCapacity,
          data.durationMinutes,
          JSON.stringify(data.tags),
          data.isActive ? 1 : 0,
          new Date().toISOString(),
        ],
      );
      const [{ id }] = await this.database.query<{ id: number }>(
        'SELECT last_insert_rowid() AS id',
      );
      return this.getExisting(id);
    });
  }

  /** Only the given fields change: `COALESCE(?, column)` keeps the column when the value is null. */
  update(id: number, changes: Partial<CourseInput>): Promise<Course> {
    return this.database.transaction(async () => {
      if (changes.code !== undefined) {
        await this.assertCodeAvailable(changes.code, id);
      }
      await this.database.run(
        `UPDATE courses
         SET code = COALESCE(?, code),
             name = COALESCE(?, name),
             description = CASE WHEN ? THEN ? ELSE description END,
             max_capacity = COALESCE(?, max_capacity),
             duration_minutes = COALESCE(?, duration_minutes),
             tags = COALESCE(?, tags),
             is_active = COALESCE(?, is_active),
             updated_at = ?
         WHERE id = ?`,
        [
          changes.code ?? null,
          changes.name ?? null,
          // An empty description clears the column.
          changes.description === undefined ? 0 : 1,
          changes.description || null,
          changes.maxCapacity ?? null,
          changes.durationMinutes ?? null,
          changes.tags === undefined ? null : JSON.stringify(changes.tags),
          changes.isActive === undefined ? null : changes.isActive ? 1 : 0,
          new Date().toISOString(),
          id,
        ],
      );
      return this.getExisting(id);
    });
  }

  async delete(id: number): Promise<void> {
    const [session] = await this.database.query<{ id: number }>(
      'SELECT id FROM sessions WHERE course_id = ? LIMIT 1',
      [id],
    );
    if (session) {
      throw new CourseInUseError(id);
    }
    await this.database.run('DELETE FROM courses WHERE id = ?', [id]);
  }

  /** The unique constraint is case sensitive: `yoga` must not coexist with `YOGA`. */
  private async assertCodeAvailable(code: string, exceptId: number | null = null): Promise<void> {
    const [used] = await this.database.query<{ id: number }>(
      'SELECT id FROM courses WHERE code = ? COLLATE NOCASE AND id IS NOT ? LIMIT 1',
      [code, exceptId],
    );
    if (used) {
      throw new DuplicateCourseCodeError(code);
    }
  }

  private async getExisting(id: number): Promise<Course> {
    const course = await this.getById(id);
    if (!course) {
      throw new Error(`Course ${id} not found`);
    }
    return course;
  }
}

/** Builds the `WHERE` clause of `search` and its `?` values. */
function buildFilter(
  query: string | undefined,
  tags: string[] | undefined,
): { where: string; params: SqlValue[] } {
  const conditions: string[] = [];
  const params: SqlValue[] = [];
  const text = query?.trim();
  if (text) {
    conditions.push('(code LIKE ? OR name LIKE ? OR description LIKE ?)');
    params.push(`%${text}%`, `%${text}%`, `%${text}%`);
  }
  if (tags && tags.length > 0) {
    // Tags are stored as a JSON array: look for each quoted tag, e.g. "Cardio".
    // One "LIKE" per tag, joined with OR: the course has at least one of the tags.
    const likes = tags.map(() => 'tags LIKE ?');
    conditions.push(`(${likes.join(' OR ')})`);
    params.push(...tags.map((tag) => `%${JSON.stringify(tag)}%`));
  }
  return { where: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '', params };
}

function toCourse(row: CourseRow): Course {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description ?? '',
    maxCapacity: row.maxCapacity,
    durationMinutes: row.durationMinutes,
    tags: row.tags ? (JSON.parse(row.tags) as string[]) : [],
    isActive: row.isActive === 1,
  };
}
