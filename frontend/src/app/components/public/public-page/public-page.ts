import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../../services/auth/auth';
import { LogoKinetik } from '../../../shared/logo-kinetik/logo-kinetik';

/** Full class strings, so that Tailwind finds them in the source. */
const WIDTHS = {
  narrow: 'w-full max-w-lg',
  wide: 'w-full max-w-5xl',
} as const;

/** Frame of the public pages outside the landing page: header with the logo, centered content. */
@Component({
  selector: 'app-public-page',
  imports: [RouterLink, LogoKinetik],
  template: `
    <header class="flex items-center justify-between gap-4 bg-brand-night px-6 py-4">
      <a
        routerLink="/"
        class="inline-block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-brand-lime"
        aria-label="Kinetik, retour à l’accueil"
      >
        <app-logo-kinetik />
      </a>
      <a
        [routerLink]="user() ? '/subscriptions' : '/'"
        [fragment]="user() ? undefined : 'formules'"
        class="-my-2 rounded-sm py-2 text-sm font-medium text-white/80 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-brand-lime"
      >
        Voir les formules
      </a>
    </header>
    <main class="flex justify-center px-6 py-10 md:py-14">
      <div [class]="widths[width()]">
        <ng-content />
      </div>
    </main>
  `,
  host: { class: 'block min-h-dvh bg-background' },
})
export class PublicPage {
  /** `narrow` for a single form, `wide` for a page with a side summary. */
  readonly width = input<keyof typeof WIDTHS>('narrow');

  protected readonly widths = WIDTHS;
  protected readonly user = inject(Auth).user;
}
