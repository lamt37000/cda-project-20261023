import { TestBed } from '@angular/core/testing';
import { ActivityMock } from './activity-mock';

describe('ActivityMock', () => {
  let service: ActivityMock;

  beforeEach(() => {
    service = TestBed.inject(ActivityMock);
  });

  it('summarizes the activities of a person', () => {
    expect(service.summary(1)).toEqual({ sessionsCount: 9, totalMinutes: 450 });
  });

  it('adds an activity', () => {
    service.add({
      personId: 1,
      sessionId: null,
      kind: 'FREE',
      title: 'Entraînement libre',
      date: '2026-11-05',
      durationMinutes: 30,
      effort: 3,
      equipmentIds: [],
    });

    expect(service.summary(1)).toEqual({ sessionsCount: 10, totalMinutes: 480 });
  });
});
