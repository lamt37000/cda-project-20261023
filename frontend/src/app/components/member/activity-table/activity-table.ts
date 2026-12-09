import { Component, input } from '@angular/core';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmCard, HlmCardContent, HlmCardHeader, HlmCardTitle } from '@spartan-ng/helm/card';

export type ActivityRow = {
  id: number;
  date: string;
  title: string;
  duration: string;
  effort: string;
};

@Component({
  imports: [HlmBadgeImports, HlmCard, HlmCardContent, HlmCardHeader, HlmCardTitle],
  selector: 'app-activity-table',
  host: { class: 'block' },
  templateUrl: './activity-table.html',
})
export class ActivityTable {
  readonly rows = input.required<ActivityRow[]>();
}
