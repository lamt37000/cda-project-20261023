import { ChartData } from '../../../models/chart.models';
import { chartDefinition, itemColor, percentages } from './chart-definitions';

const base: ChartData = {
  title: 'Test',
  type: 'line',
  labels: ['A', 'B', 'C'],
  series: [
    { name: 'Un', values: [1, 2, 3] },
    { name: 'Deux', values: [3, 2, 1], color: 'red' },
  ],
};

describe('chart definitions', () => {
  it('computes rounded percentages', () => {
    expect(percentages([170, 60, 20])).toEqual([68, 24, 8]);
    expect(percentages([0, 0])).toEqual([0, 0]);
  });

  it('uses the series color, then the theme palette', () => {
    expect(itemColor(base, 0)).toBe('var(--chart-1)');
    expect(itemColor(base, 1)).toBe('red');
  });

  it('colors donut slices from `colors`, then the palette', () => {
    const donut: ChartData = { ...base, type: 'donut', colors: ['pink'] };
    expect(itemColor(donut, 0)).toBe('pink');
    expect(itemColor(donut, 1)).toBe('var(--chart-4)');
  });

  it.each(['line', 'bar', 'donut'] as const)('builds a %s chart', (type) => {
    const definition = chartDefinition({
      ...base,
      type,
      goal: 2,
      markers: [{ label: 'B', text: 'x' }],
    });
    expect(definition).toBeTruthy();
  });
});
