import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingListItem } from '../../../../models/booking.models';
import { BookingCard } from './booking-card';

const CONFIRMED: BookingListItem = {
  id: 2,
  sessionId: 21,
  start: '2026-12-11T12:30:00',
  courseTitle: 'Cross training',
  room: 'Salle 1',
  coach: 'Camille R.',
  status: 'CONFIRMED',
  waitingRank: null,
};

const WAITING: BookingListItem = {
  ...CONFIRMED,
  id: 3,
  start: '2026-12-11T18:00:00',
  courseTitle: 'Musculation guidée',
  room: 'Salle principale',
  coach: 'Thomas B.',
  status: 'WAITING_LIST',
  waitingRank: 2,
};

describe('BookingCard', () => {
  let fixture: ComponentFixture<BookingCard>;

  const render = async (booking: BookingListItem): Promise<HTMLElement> => {
    fixture.componentRef.setInput('booking', booking);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [BookingCard] }).compileComponents();
    fixture = TestBed.createComponent(BookingCard);
  });

  it('shows the date, the session and a confirmed badge', async () => {
    const element = await render(CONFIRMED);

    expect(element.textContent).toContain('ven. 11 déc. · 12:30');
    expect(element.querySelector('h3')?.textContent).toContain('Cross training');
    expect(element.textContent).toContain('Salle 1 · Camille R.');
    expect(element.querySelector('[hlmBadge]')?.textContent).toContain('Confirmée');
    expect(element.querySelector('button')?.textContent).toContain('Annuler la réservation');
  });

  it('shows the waiting rank and a button to leave the waiting list', async () => {
    const element = await render(WAITING);

    expect(element.querySelector('[hlmBadge]')?.textContent).toContain('Attente · 2e');
    expect(element.querySelector('button')?.textContent).toContain("Quitter la liste d'attente");
  });

  it('names the session and the date in the button label', async () => {
    const element = await render(CONFIRMED);

    expect(element.querySelector('button')?.getAttribute('aria-label')).toBe(
      'Annuler la réservation : Cross training, vendredi 11 décembre à 12:30',
    );
  });

  it('emits the booking id when the button is clicked', async () => {
    const element = await render(CONFIRMED);
    const emitted: number[] = [];
    fixture.componentInstance.cancelled.subscribe((id) => emitted.push(id));

    element.querySelector('button')?.click();

    expect(emitted).toEqual([2]);
  });
});
