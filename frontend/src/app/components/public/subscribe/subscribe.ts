import { CurrencyPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { email, form, FormField, required, submit, validate } from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { CheckoutResult, MINIMUM_AGE } from '../../../models/online-subscription.models';
import { Subscription } from '../../../models/subscription.models';
import { OnlineSubscriptionService } from '../../../services/data/online-subscription/online-subscription.service';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';
import { SaveButton } from '../../../shared/ui/button/save-button/save-button';
import { InputField } from '../../../shared/ui/input-field/input-field';
import { PublicPage } from '../public-page/public-page';
import { SimulatedMailbox } from '../simulated-mailbox/simulated-mailbox';

type Step = 'form' | 'payment' | 'done';

/**
 * Online subscription from the landing page: the visitor gives an e-mail, pays on the payment
 * provider's page (simulated here), then receives a link to finish the registration.
 */
@Component({
  selector: 'app-subscribe',
  imports: [
    CurrencyPipe,
    FormField,
    RouterLink,
    HlmButton,
    InputField,
    PublicPage,
    SaveButton,
    SimulatedMailbox,
  ],
  templateUrl: './subscribe.html',
  host: { class: 'block' },
})
export class Subscribe {
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly onlineSubscription = inject(OnlineSubscriptionService);
  private readonly injector = inject(Injector);

  /** Route parameter `:subscriptionId`. */
  readonly subscriptionId = input.required<string>();

  protected readonly minimumAge = MINIMUM_AGE;
  protected readonly plan = resource({
    params: () => Number(this.subscriptionId()),
    loader: async ({ params }) => {
      const plan = Number.isInteger(params)
        ? await this.subscriptionService.getById(params)
        : undefined;
      return plan?.isActive ? plan : null;
    },
  });

  protected readonly details = signal({ email: '', adult: false, terms: false });
  protected readonly subscribeForm = form(this.details, (path) => {
    required(path.email, { message: 'Saisissez votre adresse e-mail.' });
    email(path.email, { message: 'Saisissez une adresse e-mail valide.' });
    validate(path.adult, ({ value }) =>
      value()
        ? undefined
        : {
            kind: 'required',
            message: `L’abonnement en ligne est réservé aux ${MINIMUM_AGE} ans et plus.`,
          },
    );
    validate(path.terms, ({ value }) =>
      value()
        ? undefined
        : { kind: 'required', message: 'Acceptez les conditions pour continuer.' },
    );
  });

  protected readonly step = signal<Step>('form');
  protected readonly notice = signal<string | null>(null);
  protected readonly paying = signal(false);
  protected readonly result = signal<CheckoutResult | null>(null);
  protected readonly resent = signal(false);

  private readonly stepHeading = viewChild<ElementRef<HTMLElement>>('stepHeading');

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.subscribeForm, async () => {
      this.notice.set(null);
      this.goTo('payment');
      return undefined;
    });
  }

  protected cancelPayment(): void {
    this.notice.set('Paiement annulé : aucun montant n’a été prélevé.');
    this.goTo('form');
  }

  protected async pay(plan: Subscription): Promise<void> {
    if (this.paying()) {
      return;
    }
    this.paying.set(true);
    this.notice.set(null);
    try {
      const result = await this.onlineSubscription.checkout({
        subscriptionId: plan.id,
        email: this.details().email,
      });
      this.result.set(result);
      this.goTo('done');
    } catch {
      this.notice.set(
        'Le paiement n’a pas pu être enregistré et aucun montant n’a été prélevé. Réessayez.',
      );
    } finally {
      this.paying.set(false);
    }
  }

  protected async resend(result: CheckoutResult): Promise<void> {
    const sent = await this.onlineSubscription.resendActivation(result.email);
    if (sent) {
      this.result.set({ ...result, simulatedEmail: sent });
    }
    // Same message whatever the outcome: the page does not tell who is registered.
    this.resent.set(true);
  }

  /** Changes step and moves the focus to its heading, for screen reader and keyboard users. */
  private goTo(step: Step): void {
    this.step.set(step);
    afterNextRender(() => this.stepHeading()?.nativeElement.focus(), { injector: this.injector });
  }
}
