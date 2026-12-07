export type ActivityKind = 'BOOKED' | 'FREE';

export type Activity = {
  id: number;
  personId: number;
  sessionId: number | null;
  kind: ActivityKind;
  title: string;
  date: string;
  durationMinutes: number;
  effort: number;
  equipmentIds: number[];
};

export type ActivitySummary = {
  sessionsCount: number;
  totalMinutes: number;
};

export type AnalysisResult = {
  period: string;
  sessionsCount: number;
  totalMinutes: number;
  successfulWeeks: number;
  recommendations: string[];
};

export const ACTIVITY_KIND_LABELS: Record<ActivityKind, string> = {
  BOOKED: 'Séance réservée',
  FREE: 'Entraînement libre',
};
