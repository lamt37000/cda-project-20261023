import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SimulatedEmail } from '../../../models/online-subscription.models';

/**
 * Shows the e-mail the server would send, so the journey can be tested without a mail server.
 * To be removed when the backend sends real e-mails.
 */
@Component({
  selector: 'app-simulated-mailbox',
  imports: [RouterLink],
  template: `
    <aside
      class="rounded-xl border border-dashed border-border bg-card p-4 text-sm"
      aria-labelledby="mailbox-title"
    >
      <h2 id="mailbox-title" class="font-semibold text-foreground">
        Boîte mail simulée (démonstration)
      </h2>
      <p class="mt-1 text-muted-foreground">À : {{ address() }}</p>
      @switch (email().kind) {
        @case ('ACTIVATION') {
          <p class="mt-3 text-foreground">
            Bienvenue chez Kinetik ! Votre paiement est confirmé. Finalisez votre inscription pour
            accéder à votre espace membre.
          </p>
          <a
            [routerLink]="path()"
            [queryParams]="queryParams()"
            class="mt-2 inline-block rounded-sm font-medium text-info underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring"
          >
            Finaliser mon inscription
          </a>
        }
        @case ('SIGN_IN') {
          <p class="mt-3 text-foreground">
            Votre paiement est confirmé. Vous avez déjà un compte : votre nouvel abonnement est
            visible dans votre espace membre.
          </p>
          <a
            routerLink="/sign-in"
            class="mt-2 inline-block rounded-sm font-medium text-info underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring"
          >
            Se connecter
          </a>
        }
      }
    </aside>
  `,
  host: { class: 'block' },
})
export class SimulatedMailbox {
  readonly email = input.required<SimulatedEmail>();
  readonly address = input.required<string>();

  private readonly url = computed(() => {
    const email = this.email();
    return new URL(email.kind === 'ACTIVATION' ? email.link : '/', 'http://localhost');
  });
  protected readonly path = computed(() => this.url().pathname);
  protected readonly queryParams = computed(() => Object.fromEntries(this.url().searchParams));
}
