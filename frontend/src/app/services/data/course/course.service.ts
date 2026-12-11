import { Course, CourseInput, CourseSearch } from '../../../models/course.models';
import { Page } from '../../../models/page.models';

/** Thrown by `create` / `update` when another course already uses the code (case ignored). */
export class DuplicateCourseCodeError extends Error {
  constructor(readonly code: string) {
    super(`Course code ${code} is already used`);
    this.name = 'DuplicateCourseCodeError';
  }
}

/** Thrown by `delete` when sessions (séances) still use the course. */
export class CourseInUseError extends Error {
  constructor(readonly id: number) {
    super(`Course ${id} is used by sessions`);
    this.name = 'CourseInUseError';
  }
}

/**
 * Courses (cours) data access. Components inject this class;
 * `provideSqlData()` / `provideApiData()` choose the implementation.
 */
export abstract class CourseService {
  /** One page of the courses matching `criteria`, sorted by name, with the total count. */
  abstract search(criteria: CourseSearch): Promise<Page<Course>>;
  abstract getById(id: number): Promise<Course | undefined>;
  /** Rejects with `DuplicateCourseCodeError` when the code is already used. */
  abstract create(data: CourseInput): Promise<Course>;
  /** Only the given fields change. Rejects with `DuplicateCourseCodeError` like `create`. */
  abstract update(id: number, changes: Partial<CourseInput>): Promise<Course>;
  /** Rejects with `CourseInUseError` when sessions use the course. */
  abstract delete(id: number): Promise<void>;
}
