import { Component, computed, inject, resource, signal } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { BookingListItem } from '../../../../models/booking.models';
import { Auth } from '../../../../services/auth/auth';
import { BookingService } from '../../../../services/data/booking/booking.service';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { ContainerHeader } from '../../../Shared/container-header/container-header';
import { BookingCard } from '../booking-card/booking-card';
import { SessionCalendar } from '../session-calendar/session-calendar';

@Component({
  imports: [BookingCard, ContainerHeader, HlmButton, HlmCardImports, SessionCalendar],
  selector: 'app-reservations',
  templateUrl: './reservations.html',
  styleUrl: './reservations.css',
})
export class Reservations {
  private readonly bookingService = inject(BookingService);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(Auth);

  /** Displayed view: the sessions of 3 days, or the agenda of the member. */
  protected readonly view = signal<'planning' | 'agenda'>('planning');

  private readonly personId = computed(() => this.auth.user()?.personId);

  private readonly bookings = resource({
    params: () => this.personId(),
    loader: ({ params: personId }) => this.bookingService.getByPersonId(personId),
  });

  protected readonly upcoming = computed(() => {
    const now = new Date();
    return this.bookings.hasValue()
      ? this.bookings.value().filter((booking) => new Date(booking.start) >= now)
      : [];
  });

  protected readonly isLoading = computed(() => this.bookings.isLoading());
  protected readonly loadFailed = computed(() => this.bookings.error() !== undefined);

  protected async cancel(booking: BookingListItem): Promise<void> {
    const personId = this.personId();
    if (personId === undefined) {
      return;
    }
    try {
      await this.bookingService.cancel(personId, booking.id);
      this.toast.success(`Votre réservation « ${booking.courseTitle} » est annulée.`);
      this.bookings.reload();
    } catch {
      this.toast.error("L'annulation a échoué. Réessayez dans quelques instants.");
    }
  }
}
