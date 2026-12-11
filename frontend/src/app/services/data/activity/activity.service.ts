import { Activity } from '../../../models/activity.models';
import { CrudService } from '../crud.service';

type ActivityOperations = Pick<CrudService<Activity>, 'getAll'>;

export abstract class ActivityService implements ActivityOperations {
  abstract getAll(): Promise<Activity[]>;
  abstract getByPersonId(personId: number): Promise<Activity[]>;
}
