import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChartData } from '../../../models/chart.models';
import { ChartCard } from './chart-card';

const LINE: ChartData = {
  title: 'Activité des 7 derniers jours',
  type: 'line',
  labels: ['Lun', 'Mar', 'Mer'],
  series: [
    { name: 'Réservations', values: [4, 6, 8] },
    { name: 'Présences', values: [3, 5, 7] },
  ],
  markers: [{ label: 'Mer', text: 'Record' }],
};

const BAR: ChartData = {
  title: 'Séances par semaine',
  description: 'La ligne pointillée marque votre objectif : 3 séances',
  type: 'bar',
  labels: ['S44', 'S45 (en cours)'],
  series: [{ name: 'Séances', values: [4, 2] }],
  goal: 3,
  highlight: 'S45 (en cours)',
};

const DONUT: ChartData = {
  title: 'Répartition des abonnements',
  type: 'donut',
  labels: ['Annuels', 'Mensuels', 'Autres'],
  series: [{ name: 'Abonnements', values: [170, 60, 20] }],
};

describe('ChartCard', () => {
  let fixture: ComponentFixture<ChartCard>;
  let element: HTMLElement;

  async function render(data: ChartData): Promise<void> {
    fixture.componentRef.setInput('data', data);
    await fixture.whenStable();
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(ChartCard);
    element = fixture.nativeElement;
  });

  it('shows the title and a chart named after it', async () => {
    await render(LINE);

    const title = element.querySelector('h2');
    expect(title?.textContent).toContain('Activité des 7 derniers jours');
    expect(element.querySelector('section')?.getAttribute('aria-labelledby')).toBe(title?.id);
    expect(element.querySelector('tanstack-chart')).toBeTruthy();
  });

  it('shows a legend when there are several series', async () => {
    await render(LINE);

    const items = [...element.querySelectorAll('li')].map((li) => li.textContent?.trim());
    expect(items).toEqual(['Réservations', 'Présences']);
  });

  it('shows the description and no legend for a single series', async () => {
    await render(BAR);

    expect(element.textContent).toContain('La ligne pointillée marque votre objectif');
    expect(element.querySelectorAll('li').length).toBe(0);
  });

  it('gives the values as a table for screen readers', async () => {
    await render(BAR);

    const rows = [...element.querySelectorAll('tbody tr')].map((tr) =>
      [...tr.children].map((cell) => cell.textContent?.trim()),
    );
    expect(rows).toEqual([
      ['S44', '4'],
      ['S45 (en cours)', '2'],
    ]);
  });

  it('shows every donut slice with its share in the legend', async () => {
    await render(DONUT);

    const items = [...element.querySelectorAll('li')].map((li) => li.textContent?.trim());
    expect(items).toEqual(['Annuels 68 %', 'Mensuels 24 %', 'Autres 8 %']);
  });
});
