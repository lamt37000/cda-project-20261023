import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Link back to the parent page.
 * Place it inside a routed page: the default '..' is resolved relative to that page's route.
 */
@Component({
  imports: [RouterLink],
  selector: 'app-back-link',
  template: `
    <a [routerLink]="link()" class="flex min-h-11 items-center gap-2 self-start font-semibold">
      <span aria-hidden="true">←</span>
      {{ label() }}
    </a>
  `,
})
export class BackLink {
  readonly link = input('..');
  readonly label = input('Retour');
}
