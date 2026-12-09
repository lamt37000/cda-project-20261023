import { Component, computed, inject } from '@angular/core';
import { provideIcons } from '@ng-icons/core';
import { lucideCalendar, lucideChartColumn, lucideUsers, lucideWallet } from '@ng-icons/lucide';
import { UserMock } from '../../../services/user-mock';
import { ChartCard } from '../../../shared/ui/chart-card/chart-card';
import { StatCard } from '../../../shared/ui/stat-card/stat-card';
import { AlertsCard } from '../alerts-card/alerts-card';
import { UpcomingSessions } from '../upcoming-sessions/upcoming-sessions';
import { ContainerHeader } from '../../Shared/container-header/container-header';


const INTEGER = new Intl.NumberFormat('fr-FR');
const EURO = new Intl.NumberFormat('fr-FR', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
});
const PERCENT = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 });

@Component({
  imports: [ChartCard, StatCard, UpcomingSessions, AlertsCard, ContainerHeader],
  providers: [provideIcons({ lucideUsers, lucideCalendar, lucideWallet, lucideChartColumn })],
  selector: 'app-dasbord',
  templateUrl: './dashboard.html',
})
export class Dashboard {
  protected readonly userMock = inject(UserMock);

  /** Titles and icons are fixed; the figures come from the mock. */
  protected readonly cards = computed(() => {
    const stats = this.userMock.dashboardStats();
    return [
      {
        title: 'Membres actifs',
        icon: 'lucideUsers',
        value: INTEGER.format(stats.activeMembers.value),
        trend: stats.activeMembers.trend,
      },
      {
        title: 'Séances cette semaine',
        icon: 'lucideCalendar',
        value: INTEGER.format(stats.sessionsThisWeek.value),
        trend: stats.sessionsThisWeek.trend,
      },
      {
        title: 'Recettes du mois',
        icon: 'lucideWallet',
        value: EURO.format(stats.monthlyRevenue.value),
        trend: stats.monthlyRevenue.trend,
      },
      {
        title: 'Taux d’occupation',
        icon: 'lucideChartColumn',
        value: PERCENT.format(stats.occupancyRate.value),
        trend: stats.occupancyRate.trend,
      },
    ];
  });
}
