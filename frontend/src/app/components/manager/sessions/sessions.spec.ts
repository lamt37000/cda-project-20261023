import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SessionListItem } from '../../../models/session.models';
import { SessionService } from '../../../services/data/session/session.service';
import { Sessions } from './sessions';

function session(id: number, overrides: Partial<SessionListItem> = {}): SessionListItem {
  return {
    id,
    date: '2026-11-09',
    startAt: '2026-11-09T12:30:00',
    endAt: '2026-11-09T13:30:00',
    courseTitle: `Cours ${id}`,
    room: 'Salle 2',
    duration: '60',
    status: 'PLANNED',
    ...overrides,
  };
}

async function createPage(
  getAll: () => Promise<SessionListItem[]>,
): Promise<ComponentFixture<Sessions>> {
  TestBed.configureTestingModule({
    providers: [{ provide: SessionService, useValue: { getAll } }],
  });
  const fixture = TestBed.createComponent(Sessions);
  await fixture.whenStable();
  return fixture;
}

const bodyRows = (fixture: ComponentFixture<Sessions>): string[][] =>
  Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('tbody tr')).map((row) =>
    Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent.trim()),
  );

describe('Sessions', () => {
  it('lists the sessions with formatted dates and French statuses', async () => {
    const fixture = await createPage(async () => [
      session(1, { courseTitle: 'Yoga' }),
      session(2, { status: 'DONE' }),
      session(3, { status: 'CANCELLED' }),
    ]);

    const rows = bodyRows(fixture);
    expect(rows[0]).toEqual([
      '09/11/2026',
      '12:30 - 13:30',
      'Yoga',
      'Salle 2',
      '60 min',
      'Planifiée',
    ]);
    expect(rows.map((cells) => cells[5])).toEqual(['Planifiée', 'Terminée', 'Annulée']);
  });

  it('pages the list', async () => {
    const fixture = await createPage(async () =>
      Array.from({ length: 12 }, (_, index) => session(index + 1)),
    );
    expect(bodyRows(fixture).length).toBe(10);

    fixture.nativeElement.querySelector('[aria-label="Page 2"]').click();
    await fixture.whenStable();

    expect(bodyRows(fixture).map((cells) => cells[2])).toEqual(['Cours 11', 'Cours 12']);
  });

  it('displays a message when there is no session', async () => {
    const fixture = await createPage(async () => []);

    expect(fixture.nativeElement.textContent).toContain('Aucune séance trouvée.');
  });

  it('displays an error when the loading fails', async () => {
    const fixture = await createPage(() => Promise.reject(new Error('failed')));

    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
  });
});
