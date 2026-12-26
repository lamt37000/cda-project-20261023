import { CurrencyPipe, PercentPipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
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
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCircleAlert, lucideInfo } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { CheckoutResult, MINIMUM_AGE } from '../../../models/online-subscription.models';
import {
  priceDigits,
  savingOf,
  Subscription,
  toPlanOffer,
} from '../../../models/subscription.models';
import { OnlineSubscriptionService } from '../../../services/data/online-subscription/online-subscription.service';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';
import { Auth } from '../../../services/auth/auth';
import { SaveButton } from '../../../shared/ui/button/save-button/save-button';
import { InputField } from '../../../shared/ui/input-field/input-field';
import { PublicPage } from '../public-page/public-page';
import { SimulatedMailbox } from '../simulated-mailbox/simulated-mailbox';

type Step = 'form' | 'payment' | 'done';

/** Enough for every plan offered: the gym has a handful of them. */
const MAX_PLANS = 20;

const STEPS: readonly { id: Step; label: string }[] = [
  { id: 'form', label: 'Vos coordonnées' },
  { id: 'payment', label: 'Paiement' },
  { id: 'done', label: 'Confirmation' },
];

type StepState = 'done' | 'current' | 'upcoming';

/** Full class strings, so that Tailwind finds them in the source. */
const STEP_BADGE: Record<StepState, string> = {
  done: 'grid size-7 shrink-0 place-items-center rounded-full bg-brand-night text-xs font-semibold text-white',
  current:
    'grid size-7 shrink-0 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground',
  upcoming:
    'grid size-7 shrink-0 place-items-center rounded-full border border-border bg-card text-xs font-semibold text-muted-foreground',
};

type Notice = { kind: 'info' | 'error'; text: string };

const NOTICE_CLASS: Record<Notice['kind'], string> = {
  info: 'flex gap-2 rounded-lg bg-info-light p-3 text-sm text-info',
  error: 'flex gap-2 rounded-lg bg-destructive-light p-3 text-sm text-destructive',
};

/**
 * Online subscription from the landing page: the visitor gives an e-mail, pays on the payment
 * provider's page (simulated here), then receives a link to finish the registration.
 */
@Component({
  selector: 'app-subscribe',
  imports: [
    CurrencyPipe,
    PercentPipe,
    FormField,
    RouterLink,
    HlmButton,
    NgIcon,
    InputField,
    PublicPage,
    SaveButton,
    SimulatedMailbox,
  ],
  providers: [provideIcons({ lucideCheck, lucideCircleAlert, lucideInfo })],
  templateUrl: './subscribe.html',
  host: { class: 'block' },
})
export class Subscribe {
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly onlineSubscription = inject(OnlineSubscriptionService);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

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

  /** The plan as shown on the landing page: months and price per month. */
  protected readonly offer = computed(() => {
    const plan = this.plan.hasValue() ? this.plan.value() : null;
    return plan ? toPlanOffer(plan) : null;
  });
  protected readonly digits = priceDigits;

  /** Every plan offered, to tell what the chosen one saves against the shortest one. */
  private readonly offeredPlans = resource({
    loader: async () =>
      (await this.subscriptionService.search({ page: 1, pageSize: MAX_PLANS, activeOnly: true }))
        .items,
  });
  protected readonly saving = computed(() => {
    const offer = this.offer();
    return offer && this.offeredPlans.hasValue()
      ? savingOf(offer, this.offeredPlans.value().map(toPlanOffer))
      : null;
  });

  protected readonly user = inject(Auth).user();
  protected readonly steps = this.user ? STEPS.slice(1) : STEPS;
  protected readonly stepBadge = STEP_BADGE;
  protected readonly noticeClass = NOTICE_CLASS;

  protected readonly details = signal({
    email: this.user?.email ?? '',
    adult: false,
    terms: false,
  });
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

  protected readonly step = signal<Step>(this.user ? 'payment' : 'form');
  protected readonly notice = signal<Notice | null>(null);
  protected readonly paying = signal(false);
  protected readonly result = signal<CheckoutResult | null>(null);
  protected readonly resent = signal(false);

  private readonly stepHeading = viewChild<ElementRef<HTMLElement>>('stepHeading');

  protected stepState(id: Step): StepState {
    const current = STEPS.findIndex((step) => step.id === this.step());
    const index = STEPS.findIndex((step) => step.id === id);
    return index < current ? 'done' : index === current ? 'current' : 'upcoming';
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.subscribeForm, async () => {
      this.notice.set(null);
      this.goTo('payment');
      return undefined;
    });
    if (this.subscribeForm().invalid()) {
      // Focus the first invalid field: its error is read through aria-describedby.
      afterNextRender(
        () =>
          this.host.nativeElement
            .querySelector<HTMLElement>(
              '[aria-invalid="true"], [data-matches-spartan-invalid="true"]',
            )
            ?.focus(),
        { injector: this.injector },
      );
    }
  }

  /** Back to the e-mail, from the payment step. */
  protected editEmail(): void {
    this.notice.set(null);
    this.goTo('form');
  }

  protected cancelPayment(): void {
    if (this.paying()) {
      return;
    }
    this.notice.set({ kind: 'info', text: 'Paiement annulé : aucun montant n’a été prélevé.' });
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
      this.notice.set({
        kind: 'error',
        text: 'Le paiement n’a pas pu être enregistré et aucun montant n’a été prélevé. Réessayez.',
      });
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
