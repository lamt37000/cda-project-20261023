import { formatCurrency } from '@angular/common';
import { Component, computed, inject, LOCALE_ID, resource, signal } from '@angular/core';
import { Subscription } from '../../../models/subscription.models';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';
import { SaveButton } from '../../../shared/ui/button/save-button/save-button';
import { DataTable, DataTableColumn } from '../../../shared/ui/data-table/data-table';
import { SubscriptionEditDialog } from '../subscription-edit-dialog/subscription-edit-dialog';

type SubscriptionRow = {
  id: number;
  code: string;
  name: string;
  duration: number;
  price: string;
  status: string;
};

@Component({
  imports: [DataTable, SubscriptionEditDialog, SaveButton],
  selector: 'app-subscriptions-page',
  templateUrl: './subscriptions-page.html',
})
export class SubscriptionsPage {
  private readonly subscriptionService = inject(SubscriptionService);
  private readonly locale = inject(LOCALE_ID);

  protected readonly pageSize = 10;
  protected readonly page = signal(1);

  private readonly subscriptions = resource({
    params: () => ({ page: this.page() }),
    loader: ({ params }) =>
      this.subscriptionService.search({ page: params.page, pageSize: this.pageSize }),
  });

  private readonly items = computed(() =>
    this.subscriptions.hasValue() ? this.subscriptions.value().items : [],
  );
  protected readonly total = computed(() =>
    this.subscriptions.hasValue() ? this.subscriptions.value().total : 0,
  );
  protected readonly rows = computed(() => this.items().map((item) => this.toRow(item)));
  protected readonly loadFailed = computed(() => this.subscriptions.error() !== undefined);
  protected readonly emptyMessage = computed(() =>
    this.subscriptions.isLoading() ? 'Chargement...' : 'Aucun abonnement.',
  );

  protected readonly creating = signal(false);
  protected readonly editing = signal<Subscription | undefined>(undefined);
  protected readonly editLabel = (row: SubscriptionRow) => `Modifier ${row.name}`;

  protected readonly columns: DataTableColumn<SubscriptionRow>[] = [
    { accessorKey: 'code', header: 'Code', style: { width: '180px', cellClass: 'font-semibold' } },
    { accessorKey: 'name', header: 'Libellé', style: { width: '220px' } },
    {
      accessorKey: 'duration',
      header: 'Durée en jours',
      // Aligned on the right, with room after it, so the numbers sit under the middle of the title.
      style: { width: '160px', cellClass: 'pr-18 text-right tabular-nums' },
    },
    { accessorKey: 'price', header: 'Prix', style: { width: '140px' } },
    {
      accessorKey: 'status',
      header: 'Statut',
      style: { tone: (status) => (status === 'Actif' ? 'success' : 'danger') },
    },
  ];

  protected edit(row: SubscriptionRow): void {
    this.editing.set(this.items().find((subscription) => subscription.id === row.id));
  }

  protected closeDialog(): void {
    this.creating.set(false);
    this.editing.set(undefined);
  }

  protected onSaved(): void {
    this.subscriptions.reload();
  }

  private toRow(subscription: Subscription): SubscriptionRow {
    return {
      id: subscription.id,
      code: subscription.code,
      name: subscription.name,
      duration: subscription.durationDays,
      price: formatCurrency(subscription.price, this.locale, '€', 'EUR'),
      status: subscription.isActive ? 'Actif' : 'Inactif',
    };
  }
}
