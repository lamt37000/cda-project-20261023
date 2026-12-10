import { computed, Service, signal } from '@angular/core';
import { ChartData } from '../models/chart.models';
import { DashboardStats } from '../models/dashboard.models';
import { ROLE_LABELS, User } from '../models/user.models';

/**
 * Signed-in user, mocked until the backend provides authentication.
 * Components read it with `inject(UserMock)`.
 */
@Service()
export class UserMock {
  private readonly _user = signal<User>({
    firstName: 'Ludovic',
    lastName: 'FORESTIER',
    role: 'MANAGER',
  });

  readonly user = this._user.asReadonly();
  readonly roleLabel = computed(() => ROLE_LABELS[this._user().role]);

  /** Key figures of the manager dashboard (trend: 0.082 = +8.2 %). */
  readonly dashboardStats = signal<DashboardStats>({
    activeMembers: { value: 248, trend: 0.082 },
    sessionsThisWeek: { value: 36, trend: 0.12 },
    monthlyRevenue: { value: 12850, trend: 0.052 },
    occupancyRate: { value: 0.92, trend: 0.004 },
  });

  /** Line chart: activity of the last 7 days. */
  readonly weeklyActivity = signal<ChartData>({
    title: 'Activité des 7 derniers jours',
    type: 'line',
    labels: ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'],
    series: [
      { name: 'Réservations', values: [42, 58, 82, 58, 70, 92, 80], color: 'var(--chart-3)' },
      { name: 'Présences', values: [50, 58, 54, 51, 62, 58, 61], color: 'var(--chart-1)' },
    ],
    markers: [{ label: 'Sam', text: 'Record de réservations' }],
  });

  /** Bar chart: sessions per week, with the member's goal. */
  readonly sessionsPerWeek = signal<ChartData>({
    title: 'Séances par semaine',
    description: 'La ligne pointillée marque votre objectif : 3 séances',
    type: 'bar',
    labels: ['S41', 'S42', 'S43', 'S44', 'S45 (en cours)'],
    series: [{ name: 'Séances', values: [3, 2, 3, 4, 2] }],
    goal: 3,
    highlight: 'S45 (en cours)',
    unit: 'séances',
  });

  /** Donut chart: share of each subscription type. */
  readonly subscriptionsBreakdown = signal<ChartData>({
    title: 'Répartition des abonnements',
    type: 'donut',
    labels: ['Annuels', 'Mensuels', 'Autres'],
    series: [{ name: 'Abonnements', values: [170, 60, 20] }],
    unit: 'abonnements',
  });

  /** Switch the mocked user (e.g. to test another role). */
  setUser(user: User): void {
    this._user.set(user);
  }
}
