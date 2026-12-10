import { inject, Service } from '@angular/core';
import { Activity } from '../../../models/activity.models';
import { CURRENT_MEMBER_ID } from '../../../models/person.models';
import { ActivityMock } from '../../mock/activity-mock';
import { ActivityService } from './activity.service';

/** Answers like a backend would (a Promise), with the data of `ActivityMock`. */
@Service()
export class ActivityMockService extends ActivityService {
  private readonly mock = inject(ActivityMock);

  getAll(): Promise<Activity[]> {
    return Promise.resolve(this.mock.forPerson(CURRENT_MEMBER_ID));
  }
}
