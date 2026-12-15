import { formatDate, formatNumber } from '@angular/common';
import { Component, computed, effect, inject, LOCALE_ID, resource, signal } from '@angular/core';
import { debounce, form, FormField } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import {
  PAYMENT_STATUS_LABELS,
  PaymentListItem,
  PaymentOrder,
  PaymentStatus,
} from '../../../models/payment.models';
import { PaymentService } from '../../../services/data/payment/payment.service';
import {
  DataTable,
  DataTableColumn,
  DataTableTone,
} from '../../../shared/ui/data-table/data-table';

type PaymentRow = {
  id: string;
  date: string;
  subscriptionCode: string;
  personId: number;
  memberName: string;
  amount: string;
  status: string;
};

/** Filters of the list: an empty value keeps every payment. */
type PaymentFilters = {
  status: PaymentStatus | '';
  /** ISO date (`yyyy-MM-dd`) given by the date field. */
  date: string;
  member: string;
};

/** Badge color of each status label. */
const STATUS_TONES: Record<string, DataTableTone> = {
  [PAYMENT_STATUS_LABELS.PAID]: 'success',
  [PAYMENT_STATUS_LABELS.PENDING]: 'warning',
  [PAYMENT_STATUS_LABELS.TO_INITIATE]: 'warning',
  [PAYMENT_STATUS_LABELS.FAILED]: 'danger',
};

/** Read-only list of the payments (page « Finances »), sorted by date, with filters. */
@Component({
  imports: [DataTable, FormField, NgIcon],
  providers: [provideIcons({ lucideSearch })],
  selector: 'app-payments-page',
  templateUrl: './payments-page.html',
})
export class PaymentsPage {
  private readonly paymentService = inject(PaymentService);
  private readonly locale = inject(LOCALE_ID);

  protected readonly pageSize = 10;
  protected readonly page = signal(1);
  protected readonly order = signal<PaymentOrder>('newest');
  protected readonly orderOptions: { order: PaymentOrder; label: string }[] = [
    { order: 'newest', label: 'Récent ordre' },
    { order: 'oldest', label: 'Ancien ordre' },
  ];
  /** Options of the status filter, e.g. `{ value: 'PAID', label: 'Payé' }`. */
  protected readonly statusOptions = Object.entries(PAYMENT_STATUS_LABELS).map(
    ([value, label]) => ({ value, label }),
  );

  protected readonly filterModel = signal<PaymentFilters>({ status: '', date: '', member: '' });
  protected readonly filters = form(this.filterModel, (path) => {
    // Waits for the user to stop typing before searching.
    debounce(path.member, 300);
  });

  private readonly payments = resource({
    params: () => ({ ...this.filterModel(), order: this.order(), page: this.page() }),
    loader: ({ params }) => this.paymentService.search({ ...params, pageSize: this.pageSize }),
  });

  protected readonly total = computed(() =>
    this.payments.hasValue() ? this.payments.value().total : 0,
  );
  protected readonly rows = computed(() =>
    this.payments.hasValue() ? this.payments.value().items.map((item) => this.toRow(item)) : [],
  );
  protected readonly loadFailed = computed(() => this.payments.error() !== undefined);
  protected readonly emptyMessage = computed(() =>
    this.payments.isLoading() ? 'Chargement...' : 'Aucun paiement.',
  );

  protected readonly columns: DataTableColumn<PaymentRow>[] = [
    { accessorKey: 'id', header: 'Id', style: { width: '110px', cellClass: 'tabular-nums' } },
    { accessorKey: 'date', header: 'Date', style: { width: '130px' } },
    { accessorKey: 'subscriptionCode', header: 'Formule - code', style: { width: '150px' } },
    { accessorKey: 'personId', header: 'Membre id', style: { width: '120px' } },
    {
      accessorKey: 'memberName',
      header: 'Prénom et nom du membre',
      style: {
        width: '220px',
        // Opens the users page filtered on this member.
        link: (name) => ({ path: '/users', queryParams: { query: name } }),
      },
    },
    {
      accessorKey: 'amount',
      header: 'Prix en €',
      style: { width: '120px', cellClass: 'tabular-nums' },
    },
    { accessorKey: 'status', header: 'Statut', style: { tone: (status) => STATUS_TONES[status] } },
  ];

  constructor() {
    // A new filter changes the results: go back to the first page.
    effect(() => {
      this.filterModel();
      this.page.set(1);
    });
  }

  /** Changes the sort order and goes back to the first page. */
  protected sortBy(order: PaymentOrder): void {
    this.order.set(order);
    this.page.set(1);
  }

  private toRow(payment: PaymentListItem): PaymentRow {
    return {
      // 4 → "00004", as in the mock-up.
      id: String(payment.id).padStart(5, '0'),
      date: payment.paymentDate ? formatDate(payment.paymentDate, 'dd/MM/yyyy', this.locale) : '—',
      subscriptionCode: payment.subscriptionCode,
      personId: payment.personId,
      memberName: payment.memberName,
      amount: formatNumber(payment.amount, this.locale, '1.2-2'),
      status: PAYMENT_STATUS_LABELS[payment.status],
    };
  }
}
