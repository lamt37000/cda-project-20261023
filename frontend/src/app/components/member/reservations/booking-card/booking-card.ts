import { DatePipe, formatDate } from '@angular/common';
import { Component, computed, inject, input, LOCALE_ID, output } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { BOOKING_STATUS_LABELS, BookingListItem } from '../../../../models/booking.models';

/** One booking of "Mes réservations": date, status, session and a button to cancel it. */
@Component({
  imports: [DatePipe, HlmBadgeImports, HlmButtonImports, HlmCardImports],
  selector: 'app-booking-card',
  host: { class: 'block' },
  template: `
    <article hlmCard size="sm" class="gap-1 px-3">
      <div class="flex items-center justify-between gap-2">
        <p class="text-muted-foreground text-xs">
          {{ booking().start | date: 'EEE d MMM · HH:mm' }}
        </p>
        @if (booking().status === 'CONFIRMED') {
          <span hlmBadge class="bg-success-light text-success">{{ statusLabel() }}</span>
        } @else {
          <span hlmBadge class="bg-info-light text-info">{{ statusLabel() }}</span>
        }
      </div>
      <h3 class="text-base font-semibold">{{ booking().courseTitle }}</h3>
      <p class="text-muted-foreground">{{ booking().room }} · {{ booking().coach }}</p>
      <button
        hlmBtn
        variant="outline"
        type="button"
        class="mt-2 w-full"
        [attr.aria-label]="buttonAriaLabel()"
        (click)="cancelled.emit(booking().id)"
      >
        {{ buttonLabel() }}
      </button>
    </article>
  `,
})
export class BookingCard {
  private readonly locale = inject(LOCALE_ID);

  readonly booking = input.required<BookingListItem>();
  /** Emits the id of the booking: the page cancels it. */
  readonly cancelled = output<number>();

  private readonly isWaiting = computed(() => this.booking().status === 'WAITING_LIST');

  /** « Attente · 2e » in the waiting list, the status label otherwise. */
  protected readonly statusLabel = computed(() =>
    this.isWaiting() && this.booking().waitingRank
      ? `Attente · ${this.booking().waitingRank}e`
      : BOOKING_STATUS_LABELS[this.booking().status],
  );

  protected readonly buttonLabel = computed(() =>
    this.isWaiting() ? "Quitter la liste d'attente" : 'Annuler la réservation',
  );

  /** Says which session the button is about: there is one button per card. */
  protected readonly buttonAriaLabel = computed(() => {
    const date = formatDate(this.booking().start, "EEEE d MMMM 'à' HH:mm", this.locale);
    return `${this.buttonLabel()} : ${this.booking().courseTitle}, ${date}`;
  });
}
