import { CurrencyPipe, PercentPipe } from '@angular/common';
import { Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { PlanOffer, priceDigits, savingOf, toPlanOffer } from '../../../models/subscription.models';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';

/** Enough for every plan offered: the gym has a handful of them. */
const MAX_PLANS = 20;

/** Full class strings, so that Tailwind finds them in the source. */
const CARD = {
  regular: 'relative flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8',
  featured:
    'relative flex flex-col rounded-2xl bg-brand-night p-6 text-white shadow-xl ring-2 ring-brand-lime md:p-8 lg:-my-4 lg:py-12',
} as const;

/**
 * Subscription plans (formules) offered to visitors: only the active ones, by duration.
 * The plan with the strictly lowest price per month is highlighted (a computed, true criterion).
 * Each card leads to the online subscription (pay with an e-mail, register afterwards).
 */
@Component({
  selector: 'app-subscription-plans',
  imports: [CurrencyPipe, PercentPipe, RouterLink, HlmButton, NgIcon],
  providers: [provideIcons({ lucideCheck })],
  templateUrl: './subscription-plans.html',
  host: { class: 'block' },
})
export class SubscriptionPlans {
  private readonly subscriptionService = inject(SubscriptionService);

  protected readonly card = CARD;

  protected readonly plans = resource({
    loader: async () =>
      (await this.subscriptionService.search({ page: 1, pageSize: MAX_PLANS, activeOnly: true }))
        .items,
  });

  protected readonly offers = computed<PlanOffer[]>(() =>
    this.plans.hasValue() ? this.plans.value().map(toPlanOffer) : [],
  );

  /** Saving of each plan against the shortest one, by plan id (`null`: no saving). */
  protected readonly savings = computed(
    () => new Map(this.offers().map((offer) => [offer.id, savingOf(offer, this.offers())])),
  );

  /** Plan with the strictly lowest price per month, or `null` (tie, or a single plan). */
  protected readonly bestValueId = computed(() => {
    const [first, second] = [...this.offers()].sort((a, b) => a.monthlyPrice - b.monthlyPrice);
    return first && second && first.monthlyPrice < second.monthlyPrice ? first.id : null;
  });

  protected readonly digits = priceDigits;
}
