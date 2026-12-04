import { Component, input } from '@angular/core';
import { HlmCardImports } from '@spartan-ng/helm/card';

@Component({
  imports: [HlmCardImports],
  selector: 'app-container-card',
  styleUrl: './container-card.css',
  templateUrl: './container-card.html',
  host: { class: 'block' },
})
export class ContainerCard {
  readonly titre = input.required<string>();
  readonly text = input('');
  readonly dark = input(false);
}
