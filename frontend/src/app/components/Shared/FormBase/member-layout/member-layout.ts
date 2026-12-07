import { Component, input } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Sidebar } from '../../sidebar/sidebar';

@Component({
  imports: [RouterLink, Sidebar, RouterOutlet],
  selector: 'app-member-layout',
  templateUrl: './member-layout.html',
})
export class MemberLayout {
  readonly backLink = input<string>();
  readonly backLabel = input('Retour');
}
