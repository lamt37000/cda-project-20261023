import { sessionStatus } from './session.models';

describe('sessionStatus', () => {
  const now = new Date(2026, 11, 15, 10);

  it('is planned until the session ends', () => {
    expect(sessionStatus(null, '2026-12-15T11:00:00', now)).toBe('PLANNED');
  });

  it('is done once the session has ended', () => {
    expect(sessionStatus(null, '2026-12-15T10:00:00', now)).toBe('DONE');
    expect(sessionStatus(null, '2026-12-14T18:00:00', now)).toBe('DONE');
  });

  it('is cancelled when a cancellation date is set, whatever the end', () => {
    expect(sessionStatus('2026-12-14T16:00:00', '2026-12-17T18:45:00', now)).toBe('CANCELLED');
    expect(sessionStatus('2026-12-08T14:00:00', '2026-12-10T18:00:00', now)).toBe('CANCELLED');
  });
});
