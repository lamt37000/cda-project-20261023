import { formatDate } from '@angular/common';
import { Component, computed, inject, LOCALE_ID, resource, signal } from '@angular/core';
import { Auth } from '../../../../services/auth/auth';
import { ActivityService } from '../../../../services/data/activity/activity.service';
import { ChartCard } from '../../../../shared/ui/chart-card/chart-card';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import { ContainerHeader } from '../../../Shared/container-header/container-header';
import { ActivityDialog } from '../activity-dialog/activity-dialog';
import { ActivitiesViewData, ActivityRow } from '../activities-view-data';
import { GoalSidebar } from '../goal-sidebar/goal-sidebar';
import { StatCard } from '../stat-card/stat-card';

@Component({
  imports: [ActivityDialog, ContainerHeader, StatCard, ChartCard, DataTable, GoalSidebar],
  selector: 'app-page-activities-view',
  templateUrl: './page-activities-view.html',
  styleUrl: './page-activities-view.css',
})
export class PageActivitiesView {
  protected readonly data = inject(ActivitiesViewData);
  private readonly activityService = inject(ActivityService);
  private readonly auth = inject(Auth);
  private readonly locale = inject(LOCALE_ID);

  protected readonly adding = signal(false);
  protected readonly pageSize = 10;
  protected readonly page = signal(1);

  private readonly activities = resource({
    params: () => this.auth.user()?.personId,
    loader: ({ params: personId }) => this.activityService.getByPersonId(personId),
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

  protected readonly pageRows = computed(() =>
    this.rows().slice((this.page() - 1) * this.pageSize, this.page() * this.pageSize),
  );

  protected readonly loadFailed = computed(() => this.activities.error() !== undefined);
  protected readonly emptyMessage = computed(() =>
    this.activities.isLoading() ? 'Chargement...' : 'Aucune activité enregistrée.',
  );

  protected onSaved(): void {
    this.page.set(1);
    this.activities.reload();
  }
}
