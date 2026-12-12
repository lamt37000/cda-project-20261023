import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LogoKinetik } from '../../../shared/logo-kinetik/logo-kinetik';

/** Frame of the public pages outside the landing page: header with the logo, centered content. */
@Component({
  selector: 'app-public-page',
  imports: [RouterLink, LogoKinetik],
  template: `
    <header class="bg-brand-night px-6 py-4">
      <a
        routerLink="/"
        class="inline-block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-brand-lime"
        aria-label="Kinetik, retour à l’accueil"
      >
        <app-logo-kinetik />
      </a>
    </header>
    <main class="flex justify-center px-6 py-10">
      <div class="w-full max-w-lg">
        <ng-content />
      </div>
    </main>
  `,
  host: { class: 'block min-h-dvh bg-background' },
})
export class PublicPage {}
