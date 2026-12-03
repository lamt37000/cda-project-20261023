import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MemberHeader } from '../member-header/member-header';

/** Common frame of the member pages: title, optional back link and free content. */
@Component({
  imports: [RouterLink, MemberHeader],
  selector: 'app-member-layout',
  styleUrl: './member-layout.css',
  templateUrl: './member-layout.html',
})
export class MemberLayout {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly button = input('');
  readonly backLink = input<string>();
  readonly backLabel = input('Retour');
}
