import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingListItem } from '../../../../models/booking.models';
import { Auth } from '../../../../services/auth/auth';
import { BookingService } from '../../../../services/data/booking/booking.service';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { Reservations } from './reservations';

const booking = (id: number, start: string, courseTitle: string): BookingListItem => ({
  id,
  sessionId: id,
  start,
  courseTitle,
  room: 'Salle 1',
  coach: 'Camille R.',
  status: 'CONFIRMED',
  waitingRank: null,
});

describe('Reservations', () => {
  let fixture: ComponentFixture<Reservations>;
  let bookingService: {
    getByPersonId: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    // Friday 11 December 2026, 14:00
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 11, 14) });
    bookingService = {
      getByPersonId: vi.fn(async () => [
        booking(1, '2026-12-10T18:00:00', 'Yoga doux'),
        booking(2, '2026-12-11T18:00:00', 'Cross training'),
        booking(3, '2026-12-12T10:00:00', 'Yoga'),
      ]),
      cancel: vi.fn(async () => undefined),
    };

    await TestBed.configureTestingModule({
      imports: [Reservations],
      providers: [
        { provide: BookingService, useValue: bookingService },
        { provide: Auth, useValue: { user: signal({ personId: 1 }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Reservations);
    await fixture.whenStable();
  });

  afterEach(() => vi.useRealTimers());

  const element = (): HTMLElement => fixture.nativeElement as HTMLElement;

  it('reads the bookings of the signed-in member', () => {
    expect(bookingService.getByPersonId).toHaveBeenCalledWith(1);
  });

  it('shows only the upcoming bookings, with their count', () => {
    const titles = [...element().querySelectorAll('app-booking-card h3')].map((title) =>
      title.textContent?.trim(),
    );

    expect(titles).toEqual(['Cross training', 'Yoga']);
    expect(element().querySelector('#my-bookings-title')?.textContent).toContain(
      'Mes réservations (2)',
    );
  });

  it('cancels a booking and reloads the list', async () => {
    const toast = TestBed.inject(ToastService);
    const success = vi.spyOn(toast, 'success');

    element().querySelector<HTMLButtonElement>('app-booking-card button')?.click();
    await fixture.whenStable();

    expect(bookingService.cancel).toHaveBeenCalledWith(1, 2);
    expect(success).toHaveBeenCalledWith('Votre réservation « Cross training » est annulée.');
    expect(bookingService.getByPersonId).toHaveBeenCalledTimes(2);
  });

  it('tells the member when the cancellation fails', async () => {
    bookingService.cancel.mockRejectedValue(new Error('refused'));
    const error = vi.spyOn(TestBed.inject(ToastService), 'error');

    element().querySelector<HTMLButtonElement>('app-booking-card button')?.click();
    await fixture.whenStable();

    expect(error).toHaveBeenCalled();
  });

  it('switches between the planning and the agenda', async () => {
    const button = (label: string): HTMLButtonElement | undefined =>
      [...element().querySelectorAll<HTMLButtonElement>('[role="group"] button')].find((item) =>
        item.textContent?.includes(label),
      );

    expect(button('Planning')?.getAttribute('aria-pressed')).toBe('true');
    expect(button('Mon agenda (2)')?.getAttribute('aria-pressed')).toBe('false');
    expect(element().querySelector('app-session-calendar')).not.toBeNull();

    button('Mon agenda')?.click();
    await fixture.whenStable();

    expect(button('Mon agenda')?.getAttribute('aria-pressed')).toBe('true');
    expect(element().querySelector('app-session-calendar')).toBeNull();
  });
});
