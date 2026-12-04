import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContainerHeader } from '../container-header/container-header';
import { Sidebar } from '../sidebar/sidebar';

@Component({
  imports: [RouterLink, ContainerHeader, Sidebar],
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
