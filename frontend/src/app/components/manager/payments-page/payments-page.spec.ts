import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PaymentListItem, PaymentSearch } from '../../../models/payment.models';
import { PaymentService } from '../../../services/data/payment/payment.service';
import { PaymentsPage } from './payments-page';

/** Sorted from the most recent to the oldest. */
const PAYMENTS: PaymentListItem[] = [
  {
    id: 4,
    paymentDate: '2026-11-04',
    subscriptionCode: 'ABO-Mois',
    personId: 8,
    memberName: 'Alice Doe',
    amount: 30,
    status: 'PAID',
  },
  {
    id: 3,
    paymentDate: null,
    subscriptionCode: 'ABO-1AN',
    personId: 4,
    memberName: 'Marie Durand',
    amount: 120.5,
    status: 'FAILED',
  },
];

function fakeService(): PaymentService {
  return {
    search: vi.fn(async ({ order, status, page, pageSize }: PaymentSearch) => {
      const sorted = order === 'newest' ? PAYMENTS : [...PAYMENTS].reverse();
      const matching = sorted.filter((payment) => !status || payment.status === status);
      return {
        items: matching.slice((page - 1) * pageSize, page * pageSize),
        total: matching.length,
      };
    }),
  };
}

describe('PaymentsPage', () => {
  let service: PaymentService;

  async function createPage(): Promise<ComponentFixture<PaymentsPage>> {
    TestBed.configureTestingModule({
      imports: [PaymentsPage],
      providers: [provideRouter([]), { provide: PaymentService, useValue: service }],
    });
    const fixture = TestBed.createComponent(PaymentsPage);
    await fixture.whenStable();
    return fixture;
  }

  function rowTexts(fixture: ComponentFixture<PaymentsPage>): string[] {
    return Array.from(fixture.nativeElement.querySelectorAll('tbody tr'), (row: Element) =>
      (row.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  function sortButton(fixture: ComponentFixture<PaymentsPage>, label: string): HTMLButtonElement {
    const buttons = fixture.nativeElement.querySelectorAll(
      'button',
    ) as NodeListOf<HTMLButtonElement>;
    const button = Array.from(buttons).find((b) => b.textContent?.trim() === label);
    if (!button) {
      throw new Error(`No button ${label}`);
    }
    return button;
  }

  beforeEach(() => {
    service = fakeService();
  });

  it('lists the most recent payments first, formatted in French, with their status', async () => {
    const fixture = await createPage();

    const rows = rowTexts(fixture);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toBe('00004 04/11/2026 ABO-Mois 8 Alice Doe 30,00 Payé');
    expect(rows[1]).toBe('00003 — ABO-1AN 4 Marie Durand 120,50 Échoué');
    expect(service.search).toHaveBeenCalledWith({
      order: 'newest',
      status: '',
      date: '',
      member: '',
      page: 1,
      pageSize: 10,
    });
    expect(sortButton(fixture, 'Récent ordre').getAttribute('aria-pressed')).toBe('true');
    expect(sortButton(fixture, 'Ancien ordre').getAttribute('aria-pressed')).toBe('false');
  });

  it('links each member to the users page filtered on their name', async () => {
    const fixture = await createPage();

    const link = fixture.nativeElement.querySelector('tbody a') as HTMLAnchorElement;
    expect(link.textContent?.trim()).toBe('Alice Doe');
    expect(link.getAttribute('href')).toBe('/users?query=Alice%20Doe');
  });

  it('lists the oldest payments first from "Ancien ordre" and goes back to page 1', async () => {
    const fixture = await createPage();
    fixture.componentInstance['page'].set(2);
    await fixture.whenStable();

    sortButton(fixture, 'Ancien ordre').click();
    await fixture.whenStable();

    expect(service.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ order: 'oldest', page: 1 }),
    );
    expect(rowTexts(fixture)[0]).toContain('00003');
    expect(sortButton(fixture, 'Ancien ordre').getAttribute('aria-pressed')).toBe('true');
  });

  it('offers every status in the status filter and filters on the chosen one', async () => {
    const fixture = await createPage();
    const select = fixture.nativeElement.querySelector('#payments-status') as HTMLSelectElement;
    expect(Array.from(select.options, (option) => option.textContent?.trim())).toEqual([
      'Tous les statuts',
      'À initier',
      'En attente',
      'Payé',
      'Échoué',
    ]);

    select.value = 'FAILED';
    select.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(service.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'FAILED', page: 1 }),
    );
    expect(rowTexts(fixture)).toEqual(['00003 — ABO-1AN 4 Marie Durand 120,50 Échoué']);
  });

  it('filters by payment date and goes back to page 1', async () => {
    const fixture = await createPage();
    fixture.componentInstance['page'].set(2);
    await fixture.whenStable();

    const date = fixture.nativeElement.querySelector('#payments-date') as HTMLInputElement;
    date.value = '2026-11-04';
    date.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(service.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ date: '2026-11-04', page: 1 }),
    );
  });

  it('searches the member name typed in the search field', async () => {
    const fixture = await createPage();

    fixture.componentInstance['filterModel'].update((filters) => ({ ...filters, member: 'Doe' }));
    await fixture.whenStable();

    expect(service.search).toHaveBeenLastCalledWith(expect.objectContaining({ member: 'Doe' }));
  });

  it('shows an error when the payments cannot be loaded', async () => {
    vi.mocked(service.search).mockRejectedValue(new Error('offline'));
    const fixture = await createPage();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'Impossible de charger les paiements.',
    );
    expect(rowTexts(fixture)).toEqual(['Aucun paiement.']);
  });
});
