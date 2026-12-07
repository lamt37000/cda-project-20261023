import { TestBed } from '@angular/core/testing';
import { CourseMock } from './course-mock';

describe('CourseMock', () => {
  let service: CourseMock;

  beforeEach(() => {
    service = TestBed.inject(CourseMock);
  });

  it('provides courses', () => {
    expect(service.items().length).toBeGreaterThan(0);
    expect(service.getById(1)?.name).toBe('Cross training');
  });

  it('removes a course', () => {
    const before = service.items().length;

    service.remove(1);

    expect(service.items().length).toBe(before - 1);
  });
});
