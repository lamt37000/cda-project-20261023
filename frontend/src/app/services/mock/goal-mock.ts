import { Service } from '@angular/core';
import { Goal } from '../../models/goal.models';
import { MockCrud } from './mock-crud';

const GOALS: Goal[] = [{ id: 1, personId: 1, type: 'REGULARITY', value: 3, endDate: '2026-12-31' }];

@Service()
export class GoalMock extends MockCrud<Goal> {
  constructor() {
    super(GOALS);
  }

  currentFor(personId: number): Goal | undefined {
    return this.items().find((goal) => goal.personId === personId);
  }

  setGoal(goal: Omit<Goal, 'id'>): Goal {
    this.items()
      .filter((existing) => existing.personId === goal.personId)
      .forEach((existing) => this.remove(existing.id));
    return this.add(goal);
  }
}
