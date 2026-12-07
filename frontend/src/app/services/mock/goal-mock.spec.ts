import { TestBed } from '@angular/core/testing';
import { GoalMock } from './goal-mock';

describe('GoalMock', () => {
  let service: GoalMock;

  beforeEach(() => {
    service = TestBed.inject(GoalMock);
  });

  it('provides the current goal of a person', () => {
    expect(service.currentFor(1)?.value).toBe(3);
    expect(service.currentFor(999)).toBeUndefined();
  });

  it('replaces the current goal', () => {
    service.setGoal({ personId: 1, type: 'MONTHLY_TIME', value: 10, endDate: '2027-01-31' });

    expect(service.items().filter((goal) => goal.personId === 1).length).toBe(1);
    expect(service.currentFor(1)?.type).toBe('MONTHLY_TIME');
  });
});
