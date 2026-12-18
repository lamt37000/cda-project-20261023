import { CalendarEvent, EventChange, ZonedDateTime } from '@ascentsparksoftware/angular-calendar';
import { SignedInUser } from '../../models/auth.models';
import { SessionListItem } from '../../models/session.models';
import {
  canEdit,
  isAllowedChange,
  isLocked,
  isPlannable,
  nextPlannableHour,
} from './session-rules';

/** Wednesday 11 November 2026, 10:00. */
const NOW = new Date(2026, 10, 11, 10);

/** Thursday 12 November 2026, in the future of `NOW`, taught by the person 2. */
const PILATES: SessionListItem = {
  id: 3,
  startAt: '2026-11-12T18:00:00',
  endAt: '2026-11-12T19:00:00',
  courseTitle: 'Pilates',
  room: 'Salle 1',
  professorId: 2,
  status: 'PLANNED',
};

/** Cancelled, and already over at `NOW`. */
const PAST_CANCELLED: SessionListItem = {
  ...PILATES,
  startAt: '2026-11-10T18:00:00',
  endAt: '2026-11-10T19:00:00',
  status: 'CANCELLED',
};

const user = (personId: number, roles: SignedInUser['roles']): SignedInUser => ({
  id: 10 + personId,
  personId,
  firstName: 'Jeanne',
  lastName: 'Martin',
  email: 'jeanne@example.com',
  roles,
});

const at = (date: Date): ZonedDateTime => ({ epochMs: date.getTime() }) as ZonedDateTime;

function change(
  kind: EventChange['kind'],
  start: Date,
  end: Date,
  event: Partial<CalendarEvent> | null = null,
): EventChange {
  return { kind, start: at(start), end: at(end), event: event as CalendarEvent | null };
}

describe('session rules', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
  });

  afterEach(() => vi.useRealTimers());

  describe('isLocked', () => {
    it('locks the done sessions', () => {
      expect(isLocked({ ...PILATES, status: 'DONE' }, NOW)).toBe(true);
    });

    it('locks the cancelled sessions once they are over', () => {
      expect(isLocked(PAST_CANCELLED, NOW)).toBe(true);
    });

    it('keeps a cancelled session unlocked until its end, to edit or restore it', () => {
      expect(isLocked({ ...PILATES, status: 'CANCELLED' }, NOW)).toBe(false);
    });

    it('does not lock the planned sessions', () => {
      expect(isLocked(PILATES, NOW)).toBe(false);
    });
  });

  describe('canEdit', () => {
    it.each(['MANAGER', 'OWNER'] as const)('lets a %s edit every session', (role) => {
      expect(canEdit({ ...PILATES, professorId: 7 }, user(1, [role]), NOW)).toBe(true);
    });

    it('lets a coach edit the sessions they teach', () => {
      expect(canEdit(PILATES, user(2, ['COACH']), NOW)).toBe(true);
    });

    it('does not let a coach edit the sessions of another coach', () => {
      expect(canEdit(PILATES, user(6, ['COACH']), NOW)).toBe(false);
    });

    it('lets nobody edit a locked session', () => {
      expect(canEdit(PAST_CANCELLED, user(1, ['MANAGER']), NOW)).toBe(false);
      expect(canEdit(PAST_CANCELLED, user(2, ['COACH']), NOW)).toBe(false);
    });

    it('does not let a member, an admin or a signed-out visitor edit a session', () => {
      expect(canEdit(PILATES, user(2, ['MEMBER']), NOW)).toBe(false);
      expect(canEdit(PILATES, user(2, ['ADMIN']), NOW)).toBe(false);
      expect(canEdit(PILATES, null, NOW)).toBe(false);
    });
  });

  describe('isPlannable', () => {
    it('accepts a future range inside the opening hours of one day', () => {
      expect(isPlannable(new Date(2026, 10, 12, 6), new Date(2026, 10, 12, 23))).toBe(true);
    });

    it('refuses a range outside the opening hours', () => {
      expect(isPlannable(new Date(2026, 10, 12, 5, 45), new Date(2026, 10, 12, 7))).toBe(false);
      expect(isPlannable(new Date(2026, 10, 12, 22), new Date(2026, 10, 12, 23, 15))).toBe(false);
    });

    it('refuses a range over two days', () => {
      expect(isPlannable(new Date(2026, 10, 12, 22), new Date(2026, 10, 13, 7))).toBe(false);
    });

    it('refuses a range that starts in the past', () => {
      expect(isPlannable(new Date(2026, 10, 11, 9, 45), new Date(2026, 10, 11, 11))).toBe(false);
    });

    it('compares with the given time', () => {
      const start = new Date(2026, 10, 11, 9);
      const end = new Date(2026, 10, 11, 10);
      expect(isPlannable(start, end, new Date(2026, 10, 11, 8))).toBe(true);
    });
  });

  describe('isAllowedChange', () => {
    const planned = { status: 'PLANNED', start: new Date(2026, 10, 12, 18) };

    it('accepts a move of a planned session on the same day', () => {
      const move = change('move', new Date(2026, 10, 12, 19), new Date(2026, 10, 12, 20), planned);
      expect(isAllowedChange(move)).toBe(true);
    });

    it('refuses a move to another day', () => {
      const move = change('move', new Date(2026, 10, 13, 18), new Date(2026, 10, 13, 19), planned);
      expect(isAllowedChange(move)).toBe(false);
    });

    it.each(['DONE', 'CANCELLED'])('refuses a move of a session %s', (status) => {
      const event = { ...planned, status };
      const move = change('move', new Date(2026, 10, 12, 19), new Date(2026, 10, 12, 20), event);
      expect(isAllowedChange(move)).toBe(false);
    });

    it('accepts the selection of a plannable range, and refuses one in the past', () => {
      expect(
        isAllowedChange(change('create', new Date(2026, 10, 12, 9), new Date(2026, 10, 12, 10))),
      ).toBe(true);
      expect(
        isAllowedChange(change('create', new Date(2026, 10, 10, 9), new Date(2026, 10, 10, 10))),
      ).toBe(false);
    });

    it('refuses a resize, and a change without its range', () => {
      expect(
        isAllowedChange(
          change('resize', new Date(2026, 10, 12, 18), new Date(2026, 10, 12, 20), planned),
        ),
      ).toBe(false);
      expect(isAllowedChange({ kind: 'move', event: planned as CalendarEvent })).toBe(false);
    });
  });

  describe('nextPlannableHour', () => {
    it('proposes the next full hour', () => {
      expect(nextPlannableHour(new Date(2026, 10, 11, 10, 20))).toEqual(new Date(2026, 10, 11, 11));
    });

    it('proposes the opening time before the club opens', () => {
      expect(nextPlannableHour(new Date(2026, 10, 11, 3, 10))).toEqual(new Date(2026, 10, 11, 6));
    });

    it('proposes the opening of the next day when no hour fits before closing', () => {
      expect(nextPlannableHour(new Date(2026, 10, 11, 22, 5))).toEqual(new Date(2026, 10, 12, 6));
    });
  });
});
