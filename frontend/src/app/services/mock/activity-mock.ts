import { Service } from '@angular/core';
import { Activity, ActivitySummary } from '../../models/activity.models';
import { MockCrud } from './mock-crud';

const ACTIVITIES: Activity[] = [
  {
    id: 1,
    personId: 1,
    sessionId: 5,
    kind: 'BOOKED',
    title: 'Cross training',
    date: '2026-10-30',
    durationMinutes: 60,
    effort: 4,
    equipmentIds: [3],
  },
  {
    id: 2,
    personId: 1,
    sessionId: null,
    kind: 'FREE',
    title: 'Entraînement libre',
    date: '2026-10-29',
    durationMinutes: 45,
    effort: 3,
    equipmentIds: [1],
  },
  {
    id: 3,
    personId: 1,
    sessionId: null,
    kind: 'FREE',
    title: 'Entraînement libre',
    date: '2026-10-27',
    durationMinutes: 45,
    effort: 3,
    equipmentIds: [2],
  },
  {
    id: 4,
    personId: 1,
    sessionId: 6,
    kind: 'BOOKED',
    title: 'Yoga',
    date: '2026-10-30',
    durationMinutes: 60,
    effort: 2,
    equipmentIds: [5],
  },
  {
    id: 5,
    personId: 1,
    sessionId: null,
    kind: 'FREE',
    title: 'Entraînement libre',
    date: '2026-10-23',
    durationMinutes: 45,
    effort: 4,
    equipmentIds: [4],
  },
  {
    id: 6,
    personId: 1,
    sessionId: null,
    kind: 'FREE',
    title: 'Entraînement libre',
    date: '2026-10-21',
    durationMinutes: 60,
    effort: 5,
    equipmentIds: [3, 4],
  },
  {
    id: 7,
    personId: 1,
    sessionId: null,
    kind: 'FREE',
    title: 'Entraînement libre',
    date: '2026-10-19',
    durationMinutes: 45,
    effort: 3,
    equipmentIds: [],
  },
  {
    id: 8,
    personId: 1,
    sessionId: null,
    kind: 'FREE',
    title: 'Entraînement libre',
    date: '2026-10-16',
    durationMinutes: 60,
    effort: 4,
    equipmentIds: [2],
  },
  {
    id: 9,
    personId: 1,
    sessionId: null,
    kind: 'FREE',
    title: 'Entraînement libre',
    date: '2026-10-14',
    durationMinutes: 30,
    effort: 2,
    equipmentIds: [],
  },
];

@Service()
export class ActivityMock extends MockCrud<Activity> {
  constructor() {
    super(ACTIVITIES);
  }

  forPerson(personId: number): Activity[] {
    return this.items().filter((activity) => activity.personId === personId);
  }

  summary(personId: number): ActivitySummary {
    const activities = this.forPerson(personId);
    return {
      sessionsCount: activities.length,
      totalMinutes: activities.reduce((total, activity) => total + activity.durationMinutes, 0),
    };
  }
}
