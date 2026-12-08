import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { BOOKING_STATUS_LABELS, BookingStatus } from '../../../../models/booking.models';

export type BookingRow = {
  id: number;
  course: string;
  /** `Lun. 9 nov. · 09:00` */
  when: string;
  room: string;
  status: BookingStatus;
};

/** "Mes prochaines réservations" table. */
@Component({
  imports: [RouterLink, HlmBadgeImports, HlmCardImports],
  selector: 'app-upcoming-bookings',
  host: { class: 'block' },
  template: `
    <section hlmCard class="h-full">
      <div hlmCardHeader>
        <h2 hlmCardTitle class="font-semibold">Mes prochaines réservations</h2>
        <div hlmCardAction>
          <a routerLink="/reservations" class="text-info text-sm font-medium underline"
            >Réserver une séance</a
          >
        </div>
      </div>
      <div hlmCardContent>
        @if (rows().length) {
          <table class="w-full text-left text-sm">
            <thead class="text-muted-foreground text-[13px]">
              <tr>
                <th scope="col" class="py-2 pr-2 font-medium">Séance</th>
                <th scope="col" class="p-2 font-medium">Date</th>
                <th scope="col" class="p-2 font-medium">Salle</th>
                <th scope="col" class="py-2 pl-2 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows(); track row.id) {
                <tr class="border-t">
                  <td class="py-3.5 pr-2 font-medium">{{ row.course }}</td>
                  <td class="px-2 py-3.5">{{ row.when }}</td>
                  <td class="px-2 py-3.5">{{ row.room }}</td>
                  <td class="py-3 pl-2">
                    @if (row.status === 'CONFIRMED') {
                      <span hlmBadge class="bg-success-light text-success">{{
                        statusLabels[row.status]
                      }}</span>
                    } @else {
                      <span hlmBadge class="bg-info-light text-info">{{
                        statusLabels[row.status]
                      }}</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <p class="text-muted-foreground">Aucune réservation à venir.</p>
        }
      </div>
    </section>
  `,
})
export class UpcomingBookings {
  readonly rows = input.required<readonly BookingRow[]>();
  protected readonly statusLabels = BOOKING_STATUS_LABELS;
}
