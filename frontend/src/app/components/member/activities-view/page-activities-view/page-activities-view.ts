import { Component, computed, inject } from '@angular/core';
import { ChartData } from '../../../../models/chart.models';
import { GOAL_TYPE_UNITS } from '../../../../models/goal.models';
import { CURRENT_MEMBER_ID } from '../../../../models/person.models';
import { ActivityMock } from '../../../../services/mock/activity-mock';
import { GoalMock } from '../../../../services/mock/goal-mock';
import { ChartCard } from '../../../../shared/ui/chart-card/chart-card';
import { ContainerHeader } from '../../../Shared/container-header/container-header';
import { StatCard } from '../../../Shared/stat-card/stat-card';
import { ActivityRow } from './activity-table/activity-table';
import { ActivityTable } from './activity-table/activity-table';
import { GoalSidebar } from '../../goal-sidebar/goal-sidebar';

function isoWeekNumber(dateStr: string): number {
  const date = new Date(dateStr + 'T00:00:00');
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const DATE_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

@Component({
  imports: [ContainerHeader, StatCard, ChartCard, ActivityTable, GoalSidebar],
  selector: 'app-page-activities-view',
  templateUrl: './page-activities-view.html',
  styleUrl: './page-activities-view.css',
})
export class PageActivitiesView {
  private readonly activityMock = inject(ActivityMock);
  private readonly goalMock = inject(GoalMock);

  protected readonly activities = computed(() =>
    this.activityMock.forPerson(CURRENT_MEMBER_ID).sort((a, b) => b.date.localeCompare(a.date)),
  );

  protected readonly subtitle = computed(() => {
    const acts = this.activities();
    if (acts.length === 0) return 'Aucune activité';
    const latest = new Date(acts[0].date + 'T00:00:00');
    const month = latest.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return `${capitalize(month)} · données de démonstration`;
  });

  protected readonly stats = computed(() => [
    { title: 'Séances ce mois-ci', value: `${this.activities().length}` },
    { title: "Temps d'entraînement", value: this.totalTime() },
    { title: 'Ressenti moyen', value: this.averageEffort() },
  ]);

  protected readonly goal = computed(() => this.goalMock.currentFor(CURRENT_MEMBER_ID));

  protected readonly goalLabel = computed(() => {
    const g = this.goal();
    if (!g) return '';
    return `${g.value} ${GOAL_TYPE_UNITS[g.type]}`;
  });

  protected readonly goalEndDate = computed(() => {
    const g = this.goal();
    if (!g) return '';
    return new Date(g.endDate + 'T00:00:00').toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  });

  protected readonly weeklyProgress = computed(() => {
    const g = this.goal();
    if (!g || g.type !== 'REGULARITY') return { done: 0, target: 0, percent: 0 };

    const acts = this.activities();
    if (acts.length === 0) return { done: 0, target: g.value, percent: 0 };

    const latestDate = acts[0].date;
    const latestWeek = isoWeekNumber(latestDate);
    const latestYear = new Date(latestDate + 'T00:00:00').getFullYear();

    const done = acts.filter((a) => {
      const d = new Date(a.date + 'T00:00:00');
      return isoWeekNumber(a.date) === latestWeek && d.getFullYear() === latestYear;
    }).length;

    const percent = Math.min(100, Math.round((done / g.value) * 100));
    return { done, target: g.value, percent };
  });

  protected readonly weeklyChart = computed<ChartData>(() => {
    const acts = this.activities();
    const g = this.goal();

    const weekMap = new Map<number, number>();
    for (const a of acts) {
      const week = isoWeekNumber(a.date);
      weekMap.set(week, (weekMap.get(week) ?? 0) + 1);
    }

    const weeks = [...weekMap.keys()].sort((a, b) => a - b);
    const latestWeek = weeks[weeks.length - 1] ?? 0;
    const count = Math.max(5, weeks.length);
    const startWeek = latestWeek - count + 1;
    const displayWeeks: number[] = [];
    for (let w = startWeek; w <= latestWeek; w++) {
      displayWeeks.push(w);
    }
    const last5 = displayWeeks.slice(-5);

    const labels = last5.map((w) => `S${w}`);
    const values = last5.map((w) => weekMap.get(w) ?? 0);
    const highlightLabel = labels[labels.length - 1];

    return {
      title: 'Séances par semaine',
      description: g
        ? `La ligne pointillée marque votre objectif : ${g.value} séances`
        : undefined,
      type: 'bar',
      labels,
      series: [{ name: 'Séances', values }],
      goal: g?.type === 'REGULARITY' ? g.value : undefined,
      highlight: highlightLabel,
      unit: 'séances',
    };
  });

  protected readonly activityRows = computed<ActivityRow[]>(() =>
    this.activities().map((a) => ({
      id: a.id,
      date: capitalize(DATE_FORMATTER.format(new Date(a.date + 'T00:00:00'))),
      title: a.title,
      duration: `${a.durationMinutes} min`,
      effort: `${a.effort} / 5`,
    })),
  );

  private readonly totalTime = computed(() => {
    const minutes = this.activities().reduce((sum, a) => sum + a.durationMinutes, 0);
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m > 0 ? `${h} h ${m.toString().padStart(2, '0')}` : `${h} h`;
  });

  private readonly averageEffort = computed(() => {
    const acts = this.activities();
    if (acts.length === 0) return '–';
    const avg = acts.reduce((sum, a) => sum + a.effort, 0) / acts.length;
    return `${avg.toFixed(1).replace('.', ',')} / 5`;
  });
}
