import { Component, input, output } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCard, HlmCardContent, HlmCardHeader, HlmCardTitle } from '@spartan-ng/helm/card';

export type GoalProgress = {
  done: number;
  target: number;
  percent: number;
};

@Component({
  imports: [HlmButtonImports, HlmCard, HlmCardContent, HlmCardHeader, HlmCardTitle],
  selector: 'app-goal-sidebar',
  host: { class: 'block' },
  templateUrl: './goal-sidebar.html',
})
export class GoalSidebar {
  readonly label = input.required<string>();
  readonly endDate = input.required<string>();
  readonly progress = input.required<GoalProgress>();
  readonly editClick = output();
}
