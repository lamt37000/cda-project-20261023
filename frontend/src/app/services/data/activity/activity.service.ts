import { Activity, ActivityFormOptions, ActivityInput } from '../../../models/activity.models';

export abstract class ActivityService {
  abstract getByPersonId(personId: number): Promise<Activity[]>;
  abstract getFormOptions(personId: number): Promise<ActivityFormOptions>;
  abstract create(data: ActivityInput): Promise<void>;
}
