import { Component, input } from '@angular/core';
import { HlmCardImports } from '@spartan-ng/helm/card';

@Component({
  imports: [HlmCardImports],
  selector: 'app-member-card',
  styleUrl: './member-card.css',
  templateUrl: './member-card.html',
  host: { class: 'block' },
})
export class MemberCard {
  readonly titre = input('');
  readonly text = input('');
  readonly dark = input(false);
}
