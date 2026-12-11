import { formatDate } from '@angular/common';
import { Component, computed, inject, LOCALE_ID, resource } from '@angular/core';
import { CURRENT_MEMBER_ID } from '../../../../models/person.models';
import { ActivityService } from '../../../../services/data/activity/activity.service';
import { ChartCard } from '../../../../shared/ui/chart-card/chart-card';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import { ContainerHeader } from '../../../Shared/container-header/container-header';
import { ActivitiesViewData, ActivityRow } from '../activities-view-data';
import { GoalSidebar } from '../goal-sidebar/goal-sidebar';
import { StatCard } from '../stat-card/stat-card';

@Component({
  imports: [ContainerHeader, StatCard, ChartCard, DataTable, GoalSidebar],
  selector: 'app-page-activities-view',
  templateUrl: './page-activities-view.html',
  styleUrl: './page-activities-view.css',
})
export class PageActivitiesView {
  protected readonly data = inject(ActivitiesViewData);
  private readonly activityService = inject(ActivityService);
  private readonly locale = inject(LOCALE_ID);

  private readonly activities = resource({
    loader: () => this.activityService.getByPersonId(CURRENT_MEMBER_ID),
  });

  protected readonly rows = computed<ActivityRow[]>(() =>
    [...(this.activities.hasValue() ? this.activities.value() : [])]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((activity) => ({
        id: activity.id,
        date: formatDate(activity.date, 'EEE d MMM', this.locale),
        title: activity.title,
        duration: `${activity.durationMinutes} min`,
        effort: `${activity.effort} / 5`,
        status: 'Finalisée',
      })),
  );

  protected readonly loadFailed = computed(() => this.activities.error() !== undefined);
  protected readonly emptyMessage = computed(() =>
    this.activities.isLoading() ? 'Chargement...' : 'Aucune activité enregistrée.',
  );
}
