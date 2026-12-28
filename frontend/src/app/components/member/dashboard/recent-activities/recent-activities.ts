import { DatePipe } from '@angular/common';
import { Component, input, signal } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { ActivityDialog } from '../../activities-view/activity-dialog/activity-dialog';
import { ActivityRow } from '../member-dashboard.models';

/** "Activité récente" list with the button to record a new activity. */
@Component({
  imports: [ActivityDialog, DatePipe, HlmButtonImports, HlmCardImports],
  selector: 'app-recent-activities',
  host: { class: 'block' },
  template: `
    <section hlmCard class="h-full">
      <div hlmCardHeader>
        <h2 hlmCardTitle class="font-semibold">Activité récente</h2>
      </div>
      <div hlmCardContent class="flex-1">
        @if (rows().length) {
          <ul>
            @for (row of rows(); track row.id) {
              <li class="border-t py-2.5">
                <p class="text-[15px] font-semibold">{{ row.title }}</p>
                <p class="text-muted-foreground text-[13px]">
                  {{ row.date | date: 'EEE d MMM' }} · {{ row.durationMinutes }} min
                </p>
              </li>
            }
          </ul>
        } @else {
          <p class="text-muted-foreground">Aucune activité enregistrée.</p>
        }
      </div>
      <div hlmCardFooter>
        <button
          hlmBtn
          type="button"
          class="h-11 w-full text-[15px] font-semibold"
          (click)="adding.set(true)"
        >
          Enregistrer une activité
        </button>
      </div>
    </section>

    @if (adding()) {
      <app-activity-dialog (closed)="adding.set(false)" />
    }
  `,
})
export class RecentActivities {
  readonly rows = input.required<readonly ActivityRow[]>();
  protected readonly adding = signal(false);
}
