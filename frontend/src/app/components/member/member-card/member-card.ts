import { Component, input } from '@angular/core';

@Component({
  imports: [],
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
