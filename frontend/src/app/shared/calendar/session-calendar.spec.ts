import { SessionListItem } from '../../models/session.models';
import { SESSION_STATUS_CLASSES, SESSION_STATUS_COLORS, sessionToEvent } from './session-calendar';

const PILATES: SessionListItem = {
  id: 3,
  startAt: '2026-11-12T18:00:00',
  endAt: '2026-11-12T19:00:00',
  courseTitle: 'Pilates',
  room: 'Salle 1',
  professorId: 2,
  status: 'PLANNED',
};

describe('sessionToEvent', () => {
  it('titles the event with the course, the room and the status', () => {
    expect(sessionToEvent(PILATES, false)).toEqual({
      id: '3',
      title: 'Pilates · Salle 1 · Planifiée',
      start: new Date(2026, 10, 12, 18),
      end: new Date(2026, 10, 12, 19),
      status: 'PLANNED',
      cssClass: undefined,
      isReadonly: false,
    });
  });

  it('marks done and cancelled sessions besides their color', () => {
    expect(sessionToEvent({ ...PILATES, status: 'DONE' }, true)).toEqual(
      expect.objectContaining({
        title: 'Pilates · Salle 1 · Terminée',
        cssClass: SESSION_STATUS_CLASSES.DONE,
        isReadonly: true,
      }),
    );
    expect(sessionToEvent({ ...PILATES, status: 'CANCELLED' }, true).cssClass).toBe(
      'app-calendar-event--cancelled',
    );
  });

  it('has a hex color for every status', () => {
    for (const color of Object.values(SESSION_STATUS_COLORS)) {
      expect(color).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});
