import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { GoalSummary } from '../member-dashboard.models';

/** Dark card with a progress ring: result of the member's current goal. */
@Component({
  imports: [RouterLink, HlmCardImports],
  selector: 'app-goal-card',
  host: { class: 'block' },
  template: `
    <section hlmCard variant="dark" class="h-full justify-center">
      <div hlmCardContent class="flex items-center gap-4">
        @if (goal(); as goal) {
          <div
            role="img"
            class="relative size-21 shrink-0"
            [attr.aria-label]="goal.achieved + ' sur ' + goal.target + ' ' + goal.unit"
          >
            <svg viewBox="0 0 84 84" class="size-full -rotate-90" aria-hidden="true">
              <circle
                cx="42"
                cy="42"
                r="36"
                fill="none"
                stroke-width="10"
                class="stroke-white/15"
              />
              <circle
                cx="42"
                cy="42"
                r="36"
                fill="none"
                stroke-width="10"
                stroke-linecap="round"
                pathLength="100"
                class="stroke-brand-lime"
                [attr.stroke-dasharray]="percent() + ' 100'"
              />
            </svg>
            <span
              aria-hidden="true"
              class="absolute inset-0 flex items-center justify-center text-xl font-semibold"
              >{{ goal.achieved }}/{{ goal.target }}</span
            >
          </div>
          <div class="flex flex-col gap-1">
            <h2 hlmCardTitle class="font-semibold">{{ goal.title }}</h2>
            <p hlmCardDescription>{{ goal.message }}</p>
            <a routerLink="/activities-view" class="text-brand-lime text-sm font-semibold underline"
              >Voir mon suivi</a
            >
          </div>
        } @else {
          <div class="flex flex-col gap-1">
            <h2 hlmCardTitle class="font-semibold">Mon objectif</h2>
            <p hlmCardDescription>Aucun objectif défini pour le moment.</p>
            <a routerLink="/activities-view" class="text-brand-lime text-sm font-semibold underline"
              >Définir un objectif</a
            >
          </div>
        }
      </div>
    </section>
  `,
})
export class GoalCard {
  /** Undefined when the member has no goal. */
  readonly goal = input.required<GoalSummary | undefined>();

  /** Filled part of the ring, 0 to 100. */
  protected readonly percent = computed(() => {
    const goal = this.goal();
    return goal && goal.target > 0
      ? Math.min(100, Math.round((goal.achieved / goal.target) * 100))
      : 0;
  });
}
