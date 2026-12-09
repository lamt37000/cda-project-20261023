import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SessionMock } from '../../../../services/mock/session-mock';
import { UpcomingSessions } from './upcoming-sessions';

describe('UpcomingSessions', () => {
  let fixture: ComponentFixture<UpcomingSessions>;

  const element = () => fixture.nativeElement as HTMLElement;
  const rows = () =>
    Array.from(element().querySelectorAll('tbody tr')).map((row) =>
      Array.from(row.querySelectorAll('td')).map((cell) => cell.textContent?.trim()),
    );

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UpcomingSessions],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(UpcomingSessions);
    await fixture.whenStable();
  });

  it('shows the title, the column headers and a link to all sessions', () => {
    expect(element().querySelector('h2')?.textContent).toContain('Prochaines séances');
    const headers = Array.from(element().querySelectorAll('th')).map((th) =>
      th.textContent?.trim(),
    );
    expect(headers).toEqual(['Heure', 'Cours', 'Professeur', 'Salle']);
    expect(element().querySelector('a')?.getAttribute('href')).toBe('/sessions');
  });

  it('lists the planned sessions in chronological order with their names', () => {
    expect(rows()).toEqual([
      ['09:00', 'Cross training', 'Camille Rousseau', 'Salle 1'],
      ['12:30', 'Yoga', 'Sophie Martin', 'Salle 2'],
      ['18:00', 'Musculation', 'Thomas Bernard', 'Salle principale'],
      ['17:00', 'Musculation', 'Thomas Bernard', 'Salle principale'],
    ]);
  });

  it('respects the limit', async () => {
    fixture.componentRef.setInput('limit', 2);
    await fixture.whenStable();
    expect(rows()).toHaveLength(2);
  });

  it('shows a message when no session is planned', async () => {
    const sessions = TestBed.inject(SessionMock);
    sessions.items().forEach((session) => sessions.remove(session.id));
    await fixture.whenStable();
    expect(element().querySelector('tbody')?.textContent).toContain('Aucune séance planifiée.');
  });
});
