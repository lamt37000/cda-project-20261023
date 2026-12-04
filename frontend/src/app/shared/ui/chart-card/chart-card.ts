import { Component, computed, input } from '@angular/core';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmChartImports } from '@spartan-ng/helm/chart';
import { ChartData } from '../../../models/chart.models';
import { chartDefinition, itemColor, percentages } from './chart-definitions';

interface LegendItem {
  text: string;
  color: string;
}

/**
 * Card containing a line, bar or donut chart. Give it a `ChartData` object:
 *
 * ```html
 * <app-chart-card [data]="userMock.weeklyActivity()" />
 * ```
 */
@Component({
  selector: 'app-chart-card',
  imports: [HlmCardImports, HlmChartImports],
  host: { class: 'block' },
  templateUrl: './chart-card.html',
})
export class ChartCard {
  private static nextId = 0;

  readonly data = input.required<ChartData>();
  /** Chart height in pixels (also the width of a donut). */
  readonly height = input(220);

  protected readonly titleId = `chart-card-title-${ChartCard.nextId++}`;
  protected readonly isDonut = computed(() => this.data().type === 'donut');

  /** Donut: every slice with its share. Line: the series, when there are several. Bar: none. */
  protected readonly legend = computed<LegendItem[]>(() => {
    const data = this.data();
    if (data.type === 'donut') {
      const shares = percentages(data.series[0]?.values ?? []);
      return data.labels.map((label, i) => ({
        text: `${label} ${shares[i] ?? 0} %`,
        color: itemColor(data, i),
      }));
    }
    if (data.type === 'line' && data.series.length > 1) {
      return data.series.map((serie, i) => ({ text: serie.name, color: itemColor(data, i) }));
    }
    return [];
  });

  protected readonly options = computed(() => {
    const data = this.data();
    return {
      definition: chartDefinition(data),
      ariaLabel: data.title,
      ariaDescription: data.description,
      height: this.height(),
      width: this.isDonut() ? this.height() : undefined,
    };
  });
}
