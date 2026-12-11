import { SessionListItem } from '../../../models/session.models';

export abstract class SessionService {
  abstract getAll(): Promise<SessionListItem[]>;
}
