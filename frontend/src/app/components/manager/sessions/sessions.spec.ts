import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SessionListItem } from '../../../models/session.models';
import { SessionService } from '../../../services/data/session/session.service';
import { Sessions } from './sessions';

const YOGA: SessionListItem = {
  id: 2,
  date: '2026-11-09',
  startAt: '2026-11-09T12:30:00',
  endAt: '2026-11-09T13:30:00',
  courseTitle: 'Yoga',
  room: 'Salle 2',
  duration: '60',
  status: 'PLANNED',
};

describe('Sessions', () => {
  async function render(getAll: () => Promise<SessionListItem[]>): Promise<HTMLElement> {
    TestBed.configureTestingModule({
      providers: [{ provide: SessionService, useValue: { getAll } }],
    });
    const fixture: ComponentFixture<Sessions> = TestBed.createComponent(Sessions);
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  it('displays the sessions', async () => {
    const element = await render(async () => [YOGA]);

    const items = element.querySelectorAll('li');
    expect(items.length).toBe(1);
    expect(items[0].textContent).toContain('09/11/2026 · 12:30 - 13:30 · Yoga · Salle 2 · 60 min');
  });

  it('displays a message when there is no session', async () => {
    const element = await render(async () => []);

    expect(element.textContent).toContain('Aucune séance.');
  });

  it('displays an error when the loading fails', async () => {
    const element = await render(() => Promise.reject(new Error('failed')));

    expect(element.querySelector('[role="alert"]')).not.toBeNull();
  });
});
