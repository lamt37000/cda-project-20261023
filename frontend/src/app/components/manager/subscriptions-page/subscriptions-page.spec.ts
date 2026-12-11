import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subscription, SubscriptionSearch } from '../../../models/subscription.models';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';
import { SubscriptionsPage } from './subscriptions-page';

const SUBSCRIPTIONS: Subscription[] = [
  {
    id: 1,
    code: 'ABO-Mois',
    name: 'Mensuel',
    description: '',
    durationDays: 30,
    price: 30,
    isActive: true,
  },
  {
    id: 2,
    code: 'ABO-3M',
    name: 'Trimestriel',
    description: '',
    durationDays: 90,
    price: 80.5,
    isActive: false,
  },
];

function fakeService(): SubscriptionService {
  return {
    search: vi.fn(async ({ page, pageSize }: SubscriptionSearch) => ({
      items: SUBSCRIPTIONS.slice((page - 1) * pageSize, page * pageSize),
      total: SUBSCRIPTIONS.length,
    })),
    getById: vi.fn(async (id: number) => SUBSCRIPTIONS.find((s) => s.id === id)),
    create: vi.fn(),
    update: vi.fn(),
  };
}

describe('SubscriptionsPage', () => {
  let service: SubscriptionService;

  async function createPage(): Promise<ComponentFixture<SubscriptionsPage>> {
    service = fakeService();
    TestBed.configureTestingModule({
      imports: [SubscriptionsPage],
      providers: [{ provide: SubscriptionService, useValue: service }],
    });
    const fixture = TestBed.createComponent(SubscriptionsPage);
    await fixture.whenStable();
    return fixture;
  }

  function rowTexts(fixture: ComponentFixture<SubscriptionsPage>): string[] {
    return Array.from(fixture.nativeElement.querySelectorAll('tbody tr'), (row: Element) =>
      (row.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
  }

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    HTMLDialogElement.prototype.close = vi.fn();
  });

  it('lists the subscriptions with a French formatted price and their status', async () => {
    const fixture = await createPage();

    const rows = rowTexts(fixture);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain('ABO-Mois');
    expect(rows[0]).toContain('Mensuel');
    expect(rows[0]).toMatch(/30,00\s€/);
    expect(rows[0]).toContain('Actif');
    expect(rows[1]).toMatch(/80,50\s€/);
    expect(rows[1]).toContain('Inactif');
    expect(service.search).toHaveBeenCalledWith({ page: 1, pageSize: 10 });
  });

  it('opens the creation dialog from "+ Ajouter"', async () => {
    const fixture = await createPage();

    const add = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.includes('+ Ajouter'));
    add?.click();
    await fixture.whenStable();

    expect(
      fixture.nativeElement.querySelector('app-subscription-edit-dialog h2').textContent,
    ).toContain('Nouvel abonnement');
  });

  it('opens the edition dialog from the row edit button', async () => {
    const fixture = await createPage();

    const edit = fixture.nativeElement.querySelector(
      'button[aria-label="Modifier Trimestriel"]',
    ) as HTMLButtonElement;
    edit.click();
    await fixture.whenStable();

    expect(
      fixture.nativeElement.querySelector('app-subscription-edit-dialog h2').textContent,
    ).toContain("Modifier l'abonnement");
  });

  it('reloads the list after a save and removes the dialog when it closes', async () => {
    const fixture = await createPage();
    fixture.componentInstance['creating'].set(true);
    await fixture.whenStable();
    const dialog = fixture.debugElement.query(
      (element) => element.name === 'app-subscription-edit-dialog',
    );

    dialog.triggerEventHandler('saved');
    await fixture.whenStable();
    expect(service.search).toHaveBeenCalledTimes(2);

    dialog.triggerEventHandler('closed');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('app-subscription-edit-dialog')).toBeNull();
  });
});
