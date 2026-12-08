import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCardImports } from '@spartan-ng/helm/card';

export type ActivityRow = {
  id: number;
  title: string;
  /** `Lun. 2 nov. · 60 min · ressenti 4/5 · Kettlebell` */
  details: string;
};

/** "Activité récente" list with the link to record a new activity. */
@Component({
  imports: [RouterLink, HlmButtonImports, HlmCardImports],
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
                <p class="text-muted-foreground text-[13px]">{{ row.details }}</p>
              </li>
            }
          </ul>
        } @else {
          <p class="text-muted-foreground">Aucune activité enregistrée.</p>
        }
      </div>
      <div hlmCardFooter>
        <a hlmBtn routerLink="/activities-view" class="h-11 w-full text-[15px] font-semibold"
          >Enregistrer une activité</a
        >
      </div>
    </section>
  `,
})
export class RecentActivities {
  readonly rows = input.required<readonly ActivityRow[]>();
}
