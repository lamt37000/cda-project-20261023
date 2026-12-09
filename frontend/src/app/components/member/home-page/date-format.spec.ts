import { formatDay, formatFullDate, formatTime } from './date-format';

describe('date-format', () => {
  it('formats a day in French', () => {
    expect(formatDay('2026-11-09T09:00:00')).toBe('Lun. 9 nov.');
    expect(formatDay('2026-11-09T09:00:00', true)).toBe('Lun. 9 novembre');
  });

  it('reads a date without time as a local date', () => {
    expect(formatFullDate('2026-12-01')).toBe('1 décembre 2026');
  });

  it('formats a time', () => {
    expect(formatTime('2026-11-09T09:00:00')).toBe('09:00');
  });
});
