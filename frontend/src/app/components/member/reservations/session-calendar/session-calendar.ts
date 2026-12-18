import { DatePipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronLeft, lucideChevronRight } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { addDays, isSameDay, startOfDay } from 'date-fns';

/** Number of days shown at once. */
const DAY_COUNT = 3;

/** Planning of the member: one column per day, the sessions stacked in it (sessions to come). */
@Component({
  imports: [DatePipe, HlmButton, NgIcon],
  providers: [provideIcons({ lucideChevronLeft, lucideChevronRight })],
  selector: 'app-session-calendar',
  templateUrl: './session-calendar.html',
  styleUrl: './session-calendar.css',
})
export class SessionCalendar {
  private readonly today = startOfDay(new Date());

  /** First displayed day. */
  protected readonly firstDay = signal(this.today);
  protected readonly lastDay = computed(() => addDays(this.firstDay(), DAY_COUNT - 1));

  /** The displayed days, each with a flag for today. */
  protected readonly days = computed(() =>
    Array.from({ length: DAY_COUNT }, (_, index) => {
      const date = addDays(this.firstDay(), index);
      return { date, isToday: isSameDay(date, this.today) };
    }),
  );

  protected move(direction: 1 | -1): void {
    this.firstDay.update((day) => addDays(day, direction * DAY_COUNT));
  }

  protected showToday(): void {
    this.firstDay.set(this.today);
  }
}
