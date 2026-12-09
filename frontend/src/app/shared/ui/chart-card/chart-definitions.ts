import { HLM_CHART_THEME, hlmChartTooltip } from '@spartan-ng/helm/chart';
import { barY, defineChart, dot, lineY, ruleY, text } from '@tanstack/charts';
import { pie, polar, radialArc, radialText } from '@tanstack/charts/polar';
import { scaleBand } from '@tanstack/charts/scales/band';
import { scaleLinear } from '@tanstack/charts/scales/linear';
import { scalePoint } from '@tanstack/charts/scales/point';
import { ChartData } from '../../../models/chart.models';

/**
 * Turns a `ChartData` (mock or API data) into a TanStack chart definition.
 * Pure functions: no Angular here, so they are easy to read and test.
 */

/** One row per drawn value: the same shape for every mark keeps the chart typing simple. */
export type ChartRow = {
  label: string;
  series: string;
  value: number | null;
  tooltip: string;
  highlighted: boolean;
  color: string;
};

/** Line colors, readable on white (lime is kept for highlights). */
const LINE_COLORS = ['var(--chart-1)', 'var(--chart-3)', 'var(--chart-4)'];
/** Slice colors, in the order of the Figma donut (annual, monthly, other). */
const DONUT_COLORS = [
  'var(--chart-2)',
  'var(--chart-4)',
  'var(--chart-1)',
  'var(--chart-3)',
  'var(--chart-5)',
];
const HIGHLIGHT_COLOR = 'var(--chart-2)';
const MARKER_COLOR = 'var(--chart-marker)';
const GOAL_COLOR = 'var(--muted-foreground)';

/** Space kept above the highest value for the bar labels and markers (ratio of the max). */
const TOP_SPACE = 0.15;
/** Donut hole, as a ratio of the outer radius. */
const DONUT_HOLE = 0.75;

/** Category labels only: no axis line, no tick marks. */
const X_AXIS = { line: false, ticks: { size: 0 } } as const;

const TOOLTIP = hlmChartTooltip<ChartRow>({ format: (point) => point.datum.tooltip });

export function chartDefinition(data: ChartData) {
  switch (data.type) {
    case 'bar':
      return barDefinition(data);
    case 'donut':
      return donutDefinition(data);
    default:
      return lineDefinition(data);
  }
}

/** Color of a line (by series) or of a donut slice (by label). */
export function itemColor(data: ChartData, index: number): string {
  if (data.type === 'donut') {
    return data.colors?.[index] ?? DONUT_COLORS[index % DONUT_COLORS.length];
  }
  return data.series[index]?.color ?? LINE_COLORS[index % LINE_COLORS.length];
}

/** Share of each donut slice, rounded to the nearest percent. */
export function percentages(values: readonly number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  return values.map((value) => (total ? Math.round((value / total) * 100) : 0));
}

function withUnit(value: number | null, unit?: string): string {
  return unit ? `${value} ${unit}` : `${value}`;
}

/** Highest value drawn, used to keep room for labels above it. */
function maxValue(data: ChartData): number {
  return Math.max(data.goal ?? 0, ...data.series.flatMap((serie) => serie.values));
}

function lineDefinition(data: ChartData) {
  const rows: ChartRow[] = data.series.flatMap((serie, s) =>
    data.labels.map((label, i) => {
      const value = serie.values[i] ?? null;
      return {
        label,
        series: serie.name,
        value,
        tooltip: `${label} · ${serie.name} : ${withUnit(value, data.unit)}`,
        highlighted: false,
        color: itemColor(data, s),
      };
    }),
  );

  const max = maxValue(data);
  const markers: ChartRow[] = (data.markers ?? []).map((marker) => {
    const index = data.labels.indexOf(marker.label);
    const highest = Math.max(...data.series.map((serie) => serie.values[index] ?? 0));
    return {
      label: marker.label,
      series: 'marker',
      value: highest + max * TOP_SPACE * 0.6,
      tooltip: `${marker.label} · ${marker.text}`,
      highlighted: true,
      color: MARKER_COLOR,
    };
  });

  return defineChart({
    marks: [
      lineY(rows, { x: 'label', y: 'value', z: 'series', stroke: (row: ChartRow) => row.color }),
      dot(markers, { x: 'label', y: 'value', r: 6, fill: MARKER_COLOR }),
      ...goalRule(data),
    ],
    scales: {
      x: { scale: () => scalePoint<string>().domain(data.labels).padding(0.1), axis: X_AXIS },
      y: { scale: scaleLinear().domain([0, max * (1 + TOP_SPACE)]), grid: true, axis: false },
    },
    theme: HLM_CHART_THEME,
    tooltip: TOOLTIP,
  });
}

function barDefinition(data: ChartData) {
  const serie = data.series[0];
  const color = itemColor(data, 0);
  const rows: ChartRow[] = data.labels.map((label, i) => {
    const value = serie?.values[i] ?? null;
    const highlighted = label === data.highlight;
    return {
      label,
      series: serie?.name ?? '',
      value,
      tooltip: `${label} : ${withUnit(value, data.unit)}`,
      highlighted,
      color: highlighted ? HIGHLIGHT_COLOR : color,
    };
  });

  return defineChart({
    marks: [
      barY(rows, {
        x: 'label',
        y: 'value',
        radius: 6,
        fill: (row: ChartRow) => row.color,
        stroke: (row: ChartRow) => (row.highlighted ? 'var(--chart-1)' : 'none'),
        strokeWidth: 1.5,
      }),
      ...goalRule(data),
      text(rows, { x: 'label', y: 'value', text: 'value', dy: -10, fontWeight: 600 }),
    ],
    scales: {
      x: { scale: () => scaleBand<string>().domain(data.labels).padding(0.25), axis: X_AXIS },
      y: {
        scale: scaleLinear().domain([0, maxValue(data) * (1 + TOP_SPACE)]),
        grid: false,
        axis: false,
      },
    },
    theme: HLM_CHART_THEME,
    tooltip: TOOLTIP,
  });
}

function donutDefinition(data: ChartData) {
  const values = data.series[0]?.values ?? [];
  const shares = percentages(values);
  const rows: ChartRow[] = data.labels.map((label, i) => ({
    label,
    series: data.series[0]?.name ?? '',
    value: values[i] ?? 0,
    tooltip: `${label} : ${withUnit(values[i] ?? 0, data.unit)} (${shares[i]} %)`,
    highlighted: false,
    color: itemColor(data, i),
  }));
  const center = data.center ?? `${shares[0] ?? 0}%`;

  return defineChart({
    marks: [
      polar({
        scales: {
          angle: { scale: scaleLinear().domain([0, 1]) },
          radius: { scale: scaleLinear().domain([0, 1]) },
        },
        marks: [
          radialArc(pie(rows, { value: 'value' }), {
            innerRadius: ({ radius }: { radius: number }) => radius * DONUT_HOLE,
            key: 'label',
            fill: (slice: ChartRow) => slice.color,
          }),
          radialText([{ ...rows[0], tooltip: center }], {
            angle: 0,
            radius: 0,
            text: () => center,
            key: () => 'center',
            fill: 'currentColor',
            fontSize: 32,
            fontWeight: 700,
          }),
        ],
      }),
    ],
    scales: { x: null, y: null },
    theme: HLM_CHART_THEME,
    tooltip: TOOLTIP,
  });
}

function goalRule(data: ChartData) {
  return data.goal === undefined
    ? []
    : [
        ruleY([data.goal], {
          stroke: GOAL_COLOR,
          strokeOpacity: 1,
          strokeWidth: 1.5,
          strokeDasharray: '6 4',
        }),
      ];
}
