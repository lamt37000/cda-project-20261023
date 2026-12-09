import { Component, inject } from '@angular/core';
import { ChartCard } from '../../../../shared/ui/chart-card/chart-card';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import { ContainerHeader } from '../../../Shared/container-header/container-header';
import { ActivitiesViewData } from '../activities-view-data';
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
}
