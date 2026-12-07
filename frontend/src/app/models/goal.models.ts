export type GoalType = 'REGULARITY' | 'MONTHLY_TIME' | 'FREE';

export type Goal = {
  id: number;
  personId: number;
  type: GoalType;
  value: number;
  endDate: string;
};

export const GOAL_TYPE_LABELS: Record<GoalType, string> = {
  REGULARITY: 'Régularité (séances par semaine)',
  MONTHLY_TIME: "Temps d'entraînement par mois",
  FREE: 'Objectif libre',
};

export const GOAL_TYPE_UNITS: Record<GoalType, string> = {
  REGULARITY: 'séances / semaine',
  MONTHLY_TIME: 'heures / mois',
  FREE: '',
};
