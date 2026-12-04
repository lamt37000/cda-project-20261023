import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContainerHeader } from '../container-header/container-header';

@Component({
  imports: [RouterLink, ContainerHeader],
  selector: 'app-container-layout',
  styleUrl: './container-layout.css',
  templateUrl: './container-layout.html',
})
export class ContainerLayout {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly button = input('');
  readonly backLink = input<string>();
  readonly backLabel = input('Retour');
}
