/** Chart styles supported by `<app-chart-card>`. */
export type ChartType = 'line' | 'bar' | 'donut';

/** One series: one value per entry of `ChartData.labels`. */
export interface ChartSeries {
  /** Name shown in the tooltip and the legend (French UI text). */
  name: string;
  values: readonly number[];
  /** Any CSS color. Defaults to the theme palette (`--chart-1`, `--chart-3`…). */
  color?: string;
}

/** Point to highlight on a line chart (e.g. a personal record). */
export interface ChartMarker {
  /** Label of the x axis where the marker is drawn (e.g. `'Sam'`). */
  label: string;
  /** Tooltip text, also read by screen readers. */
  text: string;
}

/**
 * Data of a chart card. Same shape for every chart type, so mocks
 * (and later the API) only have to fill it.
 */
export interface ChartData {
  title: string;
  description?: string;
  type: ChartType;
  /**
   * Line / bar: categories of the x axis, in display order (e.g. `['Lun', 'Mar', …]`).
   * Donut: name of each slice (e.g. `['Annuels', 'Mensuels', 'Autres']`).
   */
  labels: readonly string[];
  /** Line chart: one line per series. Bar and donut charts: only the first series is drawn. */
  series: readonly ChartSeries[];
  /** Bar / line chart: dashed horizontal line marking a target (e.g. 3 sessions a week). */
  goal?: number;
  /** Bar chart: label of the bar to highlight (e.g. the current week). */
  highlight?: string;
  /** Line chart: markers drawn above the highest line. */
  markers?: readonly ChartMarker[];
  /** Donut chart: one color per slice, in the order of `labels`. Defaults to the theme palette. */
  colors?: readonly string[];
  /** Donut chart: text in the center. Defaults to the percentage of the first slice. */
  center?: string;
  /** Unit appended to values in the tooltip (e.g. `'séances'`). */
  unit?: string;
}
