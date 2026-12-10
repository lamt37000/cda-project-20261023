/** One figure of the dashboard with its evolution (0.082 = +8.2 %). */
export type StatFigure = {
  value: number;
  trend: number;
};

/** Figures shown in the stat cards of the manager dashboard. */
export type DashboardStats = {
  /** Number of active members. */
  activeMembers: StatFigure;
  /** Number of sessions this week. */
  sessionsThisWeek: StatFigure;
  /** Revenue of the month, in euros. */
  monthlyRevenue: StatFigure;
  /** Occupancy rate (0.92 = 92 %). */
  occupancyRate: StatFigure;
};
