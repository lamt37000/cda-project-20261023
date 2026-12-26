import { Component, inject, resource } from '@angular/core';
import { Auth } from '../../../services/auth/auth';
import { UserService } from '../../../services/data/user/user.service';
import { SubscriptionPlans } from '../../public/subscription-plans/subscription-plans';
import { ContainerHeader } from '../../Shared/container-header/container-header';

@Component({
  selector: 'app-member-subscriptions',
  imports: [ContainerHeader, SubscriptionPlans],
  template: `
    <app-container-header headerTitle="Les formules" headerSubTitle="Nos abonnements proposés" />
    @if (current.error()) {
      <p role="alert" class="bg-destructive-light text-destructive mt-5 rounded-lg p-3">
        Votre abonnement actuel ne peut pas être affiché pour le moment.
      </p>
    }
    <h2 class="sr-only">Formules disponibles</h2>
    <app-subscription-plans
      class="mt-10"
      [member]="true"
      [subscriptions]="current.hasValue() ? current.value() : []"
    />
  `,
})
export class MemberSubscriptions {
  private readonly userService = inject(UserService);
  private readonly personId = inject(Auth).user()!.personId;

  protected readonly current = resource({
    loader: async () => {
      const today = new Date().toISOString().slice(0, 10);
      const subscriptions = await this.userService.getSubscriptions(this.personId);
      return subscriptions.filter((item) => item.status === 'ACTIVE' && item.endDate >= today);
    },
  });
}
