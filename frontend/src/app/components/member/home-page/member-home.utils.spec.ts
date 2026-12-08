import { Activity } from '../../../models/activity.models';
import { Goal } from '../../../models/goal.models';
import {
  computeGoalProgress,
  formatDay,
  formatFullDate,
  formatTime,
  parseDate,
} from './member-home.utils';

function activity(date: string, durationMinutes = 60): Activity {
  return {
    id: 1,
    personId: 1,
    sessionId: null,
    kind: 'FREE',
    title: 'Entraînement libre',
    date,
    durationMinutes,
    effort: 3,
    equipmentIds: [],
  };
}

const regularity: Goal = {
  id: 1,
  personId: 1,
  type: 'REGULARITY',
  value: 3,
  endDate: '2026-12-31',
};
// Friday 30 October 2026: the week runs from Monday 26 to Sunday 1 November.
const today = new Date(2026, 9, 30);

describe('member home utils', () => {
  it('parses a date without time as a local date', () => {
    const date = parseDate('2026-11-09');
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([2026, 10, 9]);
  });

  it('formats dates and times in French', () => {
    expect(formatDay('2026-11-09T09:00:00')).toBe('Lun. 9 nov.');
    expect(formatDay('2026-11-09T09:00:00', true)).toBe('Lun. 9 novembre');
    expect(formatFullDate('2026-12-01')).toBe('1 décembre 2026');
    expect(formatTime('2026-11-09T09:00:00')).toBe('09:00');
  });

  it('counts the activities of the current week for a regularity goal', () => {
    const progress = computeGoalProgress(
      regularity,
      [activity('2026-10-25'), activity('2026-10-26'), activity('2026-11-01')],
      today,
    );
    expect(progress).toEqual({
      title: 'Objectif de la semaine',
      achieved: 2,
      target: 3,
      unit: 'séances / semaine',
      percent: 67,
      message: "Plus qu'une séance pour l'atteindre",
    });
  });

  it('says when the goal is reached and caps the percentage', () => {
    const progress = computeGoalProgress(
      { ...regularity, value: 1 },
      [activity('2026-10-27'), activity('2026-10-28')],
      today,
    );
    expect(progress.percent).toBe(100);
    expect(progress.message).toBe('Objectif atteint, bravo !');
  });

  it('sums the hours of the current month for a monthly time goal', () => {
    const progress = computeGoalProgress(
      { ...regularity, type: 'MONTHLY_TIME', value: 10 },
      [activity('2026-10-02', 90), activity('2026-10-20', 60), activity('2026-09-30', 120)],
      today,
    );
    expect(progress.achieved).toBe(2.5);
    expect(progress.message).toBe("Plus que 7,5 h pour l'atteindre");
  });

  it('has no computed result for a free goal', () => {
    const progress = computeGoalProgress({ ...regularity, type: 'FREE' }, [], today);
    expect(progress.achieved).toBeNull();
  });
});
