import { Service, signal } from '@angular/core';
import { ChartData } from '../../../models/chart.models';
import { DataTableColumn } from '../../../shared/ui/data-table/data-table';
import { GoalProgress } from './goal-sidebar/goal-sidebar';

export type ActivityRow = {
  id: number;
  date: string;
  title: string;
  duration: string;
  effort: string;
  status: string;
};

@Service()
export class ActivitiesViewData {
  readonly subtitle = signal('Novembre 2026').asReadonly();

  readonly stats = signal([
    { title: 'Séances ce mois-ci', value: '9' },
    { title: "Temps d'entraînement", value: '7 h 30' },
    { title: 'Ressenti moyen', value: '3,3 / 5' },
  ]).asReadonly();

  readonly goalLabel = signal('3 séances / semaine').asReadonly();
  readonly goalEndDate = signal('31 décembre 2026').asReadonly();
  readonly goalProgress = signal<GoalProgress>({ done: 2, target: 3, percent: 67 }).asReadonly();

  readonly chart = signal<ChartData>({
    title: 'Séances par semaine',
    description: 'Objectif : 3 séances',
    type: 'bar',
    labels: ['S41', 'S42', 'S43', 'S44', 'S45'],
    series: [{ name: 'Séances', values: [1, 2, 3, 2, 3] }],
    goal: 3,
    highlight: 'S45',
    unit: 'séances',
  }).asReadonly();

  readonly columns: DataTableColumn<ActivityRow>[] = [
    { accessorKey: 'date', header: 'Date', style: { width: '150px' } },
    { accessorKey: 'title', header: 'Activité', style: { cellClass: 'font-semibold' } },
    { accessorKey: 'duration', header: 'Durée', style: { width: '100px' } },
    { accessorKey: 'effort', header: 'Ressenti', style: { width: '100px' } },
    {
      accessorKey: 'status',
      header: 'Statut',
      style: { tone: (status: string) => (status === 'Finalisée' ? 'success' : 'warning') },
    },
  ];
}
