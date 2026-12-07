import { inject, Service, signal } from '@angular/core';
import { AnalysisResult } from '../../models/activity.models';
import { CURRENT_MEMBER_ID } from '../../models/person.models';
import { ActivityMock } from './activity-mock';

@Service()
export class AnalysisMock {
  private readonly activities = inject(ActivityMock);
  private readonly _result = signal<AnalysisResult | null>(null);

  readonly result = this._result.asReadonly();

  request(): void {
    const summary = this.activities.summary(CURRENT_MEMBER_ID);
    this._result.set({
      period: 'Novembre 2026',
      sessionsCount: summary.sessionsCount,
      totalMinutes: summary.totalMinutes,
      successfulWeeks: 3,
      recommendations: [
        'Vous êtes régulier : essayez d’allonger légèrement vos séances.',
        'Ajoutez une séance de yoga pour travailler la souplesse.',
      ],
    });
  }
}
