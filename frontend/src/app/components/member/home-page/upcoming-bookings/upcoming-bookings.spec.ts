import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideFrenchLocale } from '../../../../shared/locale';
import { UpcomingBookings } from './upcoming-bookings';

describe('UpcomingBookings', () => {
  let fixture: ComponentFixture<UpcomingBookings>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [UpcomingBookings],
      providers: [provideRouter([]), provideFrenchLocale()],
    }).compileComponents();

    fixture = TestBed.createComponent(UpcomingBookings);
  });

  it('lists the bookings with their status', async () => {
    fixture.componentRef.setInput('rows', [
      {
        id: 1,
        course: 'Cross training',
        start: '2026-11-09T09:00:00',
        room: 'Salle 1',
        status: 'CONFIRMED',
      },
      {
        id: 2,
        course: 'Musculation',
        start: '2026-11-11T17:00:00',
        room: 'Salle principale',
        status: 'PENDING',
      },
    ]);
    await fixture.whenStable();
    const rows = (fixture.nativeElement as HTMLElement).querySelectorAll('tbody tr');

    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('lun. 9 nov. · 09:00');
    expect(rows[0].textContent).toContain('Confirmée');
    expect(rows[1].textContent).toContain('En attente');
  });

  it('shows an empty state', async () => {
    fixture.componentRef.setInput('rows', []);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('table')).toBeNull();
    expect(element.textContent).toContain('Aucune réservation à venir.');
  });
});
