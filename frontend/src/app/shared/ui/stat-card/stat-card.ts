import { Component, computed, input } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { HlmCardImports } from '@spartan-ng/helm/card';

const TREND_FORMAT = new Intl.NumberFormat('fr-FR', {
  style: 'percent',
  maximumFractionDigits: 1,
  signDisplay: 'exceptZero',
});

/** Card showing one key figure: icon, value, label and evolution. */
@Component({
  imports: [HlmCardImports, NgIcon],
  selector: 'app-stat-card',
  templateUrl: './stat-card.html',
  host: { class: 'block' },
})
export class StatCard {
  /** Name of the `@ng-icons` icon (it must be provided by the parent component). */
  readonly icon = input.required<string>();
  readonly label = input.required<string>();
  /** Value already formatted for display (e.g. `12 850 €`). */
  readonly value = input.required<string>();
  /** Evolution as a ratio (0.082 = +8.2 %). */
  readonly trend = input.required<number>();

  protected readonly trendText = computed(() => TREND_FORMAT.format(this.trend()));
  protected readonly trendClass = computed(() =>
    this.trend() < 0 ? 'text-destructive' : 'text-success',
  );
}
