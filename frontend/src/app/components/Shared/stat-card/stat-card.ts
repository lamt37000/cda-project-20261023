import { Component, input } from '@angular/core';
import { HlmCard, HlmCardContent, HlmCardHeader, HlmCardTitle } from '@spartan-ng/helm/card';

@Component({
  imports: [HlmCard, HlmCardContent, HlmCardHeader, HlmCardTitle],
  selector: 'app-stat-card',
  host: { class: 'block' },
  template: `
    <div hlmCard class="h-full">
      <div hlmCardHeader>
        <h2 hlmCardTitle>{{ title() }}</h2>
      </div>
      <div hlmCardContent>
        <p class="text-3xl font-bold">{{ value() }}</p>
      </div>
    </div>
  `,
})
export class StatCard {
  readonly title = input.required<string>();
  readonly value = input.required<string>();
}
