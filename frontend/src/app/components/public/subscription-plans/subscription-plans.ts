import { CurrencyPipe } from '@angular/common';
import { Component, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';

/** Enough for every plan offered: the gym has a handful of them. */
const MAX_PLANS = 20;

/** Subscription plans (formules) offered to visitors: only the active ones, by duration. */
@Component({
  selector: 'app-subscription-plans',
  imports: [CurrencyPipe, RouterLink, HlmButton],
  templateUrl: './subscription-plans.html',
  host: { class: 'block' },
})
export class SubscriptionPlans {
  private readonly subscriptionService = inject(SubscriptionService);

  protected readonly plans = resource({
    loader: async () =>
      (
        await this.subscriptionService.search({ page: 1, pageSize: MAX_PLANS, activeOnly: true })
      ).items,
  });
}
