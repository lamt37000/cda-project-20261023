import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Course, CourseInput, CourseSearch } from '../../../models/course.models';
import { Page } from '../../../models/page.models';
import { API_BASE_URL } from '../api/api-config';
import { CourseInUseError, CourseService, DuplicateCourseCodeError } from './course.service';

@Service()
export class CourseApiService extends CourseService {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/courses`;

  search({ query, tags, page, pageSize }: CourseSearch): Promise<Page<Course>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (query) {
      params = params.set('query', query);
    }
    // One `tags` parameter per type: ?tags=Cardio&tags=Yoga
    for (const tag of tags ?? []) {
      params = params.append('tags', tag);
    }
    return firstValueFrom(this.http.get<Page<Course>>(this.url, { params }));
  }

  async getById(id: number): Promise<Course | undefined> {
    try {
      return await firstValueFrom(this.http.get<Course>(`${this.url}/${id}`));
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        return undefined;
      }
      throw error;
    }
  }

  async create(data: CourseInput): Promise<Course> {
    try {
      return await firstValueFrom(this.http.post<Course>(this.url, data));
    } catch (error) {
      throw toCourseError(error, () => new DuplicateCourseCodeError(data.code));
    }
  }

  async update(id: number, changes: Partial<CourseInput>): Promise<Course> {
    try {
      return await firstValueFrom(this.http.patch<Course>(`${this.url}/${id}`, changes));
    } catch (error) {
      throw toCourseError(error, () => new DuplicateCourseCodeError(changes.code ?? ''));
    }
  }

  async delete(id: number): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(`${this.url}/${id}`));
    } catch (error) {
      throw toCourseError(error, () => new CourseInUseError(id));
    }
  }
}

/** The API answers 409 Conflict for a used code or a course that sessions still use. */
function toCourseError(error: unknown, conflictError: () => Error): unknown {
  if (error instanceof HttpErrorResponse && error.status === 409) {
    return conflictError();
  }
  return error;
}
