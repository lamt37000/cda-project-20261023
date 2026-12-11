import { TestBed } from '@angular/core/testing';
import { CURRENT_MEMBER_ID } from '../../../models/person.models';
import { ActivityMockService } from './activity-mock.service';

describe('ActivityMockService', () => {
  let service: ActivityMockService;

  beforeEach(() => {
    service = TestBed.inject(ActivityMockService);
  });

  it('returns all the activities', async () => {
    expect((await service.getAll()).length).toBe(9);
  });

  it('returns the activities of a person', async () => {
    const activities = await service.getByPersonId(CURRENT_MEMBER_ID);

    expect(activities.length).toBeGreaterThan(0);
    expect(activities.every((activity) => activity.personId === CURRENT_MEMBER_ID)).toBe(true);
  });

  it('returns no activity for an unknown person', async () => {
    expect(await service.getByPersonId(999)).toEqual([]);
  });
});
