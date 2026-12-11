import { readFileSync } from 'node:fs';
import { TestBed } from '@angular/core/testing';
import { CourseInput } from '../../../models/course.models';
import { SQL_DATABASE_CONFIG } from '../sql/sql-database';
import { CourseSqlService } from './course-sql.service';
import { CourseInUseError, DuplicateCourseCodeError } from './course.service';

const NEW_COURSE: CourseInput = {
  code: 'BOXE',
  name: 'Boxe',
  description: 'Cours de boxe anglaise.',
  maxCapacity: 10,
  durationMinutes: 60,
  tags: ['Cardio', 'Muscle'],
  isActive: true,
};

describe('CourseSqlService', () => {
  let service: CourseSqlService;

  /** Names of the first page of courses matching the criteria. */
  async function names(criteria: { query?: string; tags?: string[] } = {}): Promise<string[]> {
    const page = await service.search({ ...criteria, page: 1, pageSize: 20 });
    return page.items.map((course) => course.name);
  }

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
    service = TestBed.inject(CourseSqlService);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the courses of the dump sorted by name', async () => {
    const page = await service.search({ page: 1, pageSize: 10 });

    expect(page.total).toBe(6);
    expect(page.items.map((c) => c.code)).toEqual([
      'CROSS',
      'CARDIO',
      'MUSCU',
      'PILATES',
      'YOGA',
      'ZUMBA',
    ]);
    expect(page.items[5]).toEqual({
      id: 5,
      code: 'ZUMBA',
      name: 'Zumba',
      description: 'Activité cardio dynamique combinant danse et mouvements fitness sur musique.',
      maxCapacity: 25,
      durationMinutes: 30,
      tags: ['Rythme', 'Cardio'],
      isActive: true,
    });
  });

  it('returns one page at a time', async () => {
    const page = await service.search({ page: 2, pageSize: 4 });

    expect(page.total).toBe(6);
    expect(page.items.map((c) => c.code)).toEqual(['YOGA', 'ZUMBA']);
  });

  it('finds the courses by name, code or description', async () => {
    expect(await names({ query: 'yoga' })).toEqual(['Yoga']);
    expect(await names({ query: 'CROSS' })).toEqual(['Cross training']);
    expect(await names({ query: 'gainage' })).toEqual(['Pilates']);
  });

  it('filters the courses by tag', async () => {
    expect(await names({ tags: ['Cardio'] })).toEqual([
      'Cross training',
      'Fitness Cardio',
      'Zumba',
    ]);
    expect(await names({ tags: ['Cardio'], query: 'zum' })).toEqual(['Zumba']);
  });

  it('finds the courses having at least one of several tags', async () => {
    expect(await names({ tags: ['Muscle', 'Rythme'] })).toEqual(['Musculation', 'Zumba']);
  });

  it('lists all the courses when no tag is selected', async () => {
    expect(await names({ tags: [] })).toHaveLength(6);
  });

  it('returns undefined for an unknown id', async () => {
    expect(await service.getById(999)).toBeUndefined();
  });

  it('creates a course', async () => {
    const created = await service.create(NEW_COURSE);

    expect(created).toEqual({ id: expect.any(Number), ...NEW_COURSE });
    expect(await service.getById(created.id)).toEqual(created);
  });

  it.each(['YOGA', 'yoga'])('refuses the code %s already used', async (code) => {
    await expect(service.create({ ...NEW_COURSE, code })).rejects.toBeInstanceOf(
      DuplicateCourseCodeError,
    );
    expect((await service.search({ page: 1, pageSize: 10 })).total).toBe(6);
  });

  it('lets a course keep its own code but not take the code of another one', async () => {
    expect((await service.update(4, { code: 'yoga' })).code).toBe('yoga');
    await expect(service.update(4, { code: 'zumba' })).rejects.toBeInstanceOf(
      DuplicateCourseCodeError,
    );
  });

  it('updates only the given fields', async () => {
    const updated = await service.update(2, { maxCapacity: 18, tags: [], isActive: false });

    expect(updated).toEqual({
      id: 2,
      code: 'CARDIO',
      name: 'Fitness Cardio',
      description:
        "Entraînement cardiovasculaire visant à améliorer l'endurance et brûler des calories.",
      maxCapacity: 18,
      durationMinutes: 45,
      tags: [],
      isActive: false,
    });
  });

  it('rejects the update of an unknown course', async () => {
    await expect(service.update(999, { name: 'Fantôme' })).rejects.toThrow();
  });

  it('deletes a course that no session uses', async () => {
    // A new course: no session of the seed data uses it.
    const course = await service.create(NEW_COURSE);

    await service.delete(course.id);

    expect(await service.getById(course.id)).toBeUndefined();
  });

  it('refuses to delete a course used by sessions', async () => {
    await expect(service.delete(1)).rejects.toBeInstanceOf(CourseInUseError);
    expect(await service.getById(1)).toBeDefined();
  });
});
