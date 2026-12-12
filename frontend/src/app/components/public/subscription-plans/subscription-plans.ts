import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { Subscription } from '../../../models/subscription.models';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';

/** Enough for every plan offered: the gym has a handful of them. */
const MAX_PLANS = 20;

/** Average month: 30 days → 1 month, 90 → 3, 365 → 12. */
const DAYS_PER_MONTH = 365.25 / 12;

/** Full class strings, so that Tailwind finds them in the source. */
const CARD = {
  regular: 'relative flex flex-col rounded-2xl border border-border bg-card p-6 shadow-sm md:p-8',
  featured:
    'relative flex flex-col rounded-2xl bg-brand-night p-6 text-white shadow-xl ring-2 ring-brand-lime md:p-8 lg:-my-4 lg:py-12',
} as const;

export type PlanOffer = Subscription & {
  /** Duration rounded to whole months (at least 1). */
  months: number;
  monthlyPrice: number;
};

/**
 * Subscription plans (formules) offered to visitors: only the active ones, by duration.
 * The plan with the strictly lowest price per month is highlighted (a computed, true criterion).
 * Each card leads to the online subscription (pay with an e-mail, register afterwards).
 */
@Component({
  selector: 'app-subscription-plans',
  imports: [CurrencyPipe, RouterLink, HlmButton, NgIcon],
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
    this.plans.hasValue()
      ? this.plans.value().map((plan) => {
          const months = Math.max(1, Math.round(plan.durationDays / DAYS_PER_MONTH));
          return { ...plan, months, monthlyPrice: plan.price / months };
        })
      : [],
  );

  /** Plan with the strictly lowest price per month, or `null` (tie, or a single plan). */
  protected readonly bestValueId = computed(() => {
    const [first, second] = [...this.offers()].sort((a, b) => a.monthlyPrice - b.monthlyPrice);
    return first && second && first.monthlyPrice < second.monthlyPrice ? first.id : null;
  });

  /** Digits for the currency pipe: none for round prices (30 €), two otherwise (26,67 €). */
  protected digits(amount: number): string {
    return Number.isInteger(Math.round(amount * 100) / 100) ? '1.0-0' : '1.2-2';
  }
}
