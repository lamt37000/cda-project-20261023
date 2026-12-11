import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subscription } from '../../../models/subscription.models';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';
import { SubscriptionPlans } from './subscription-plans';

const ACTIVE_PLANS: Subscription[] = [
  {
    id: 1,
    code: 'ABO-Mois',
    name: 'Mensuel',
    description: 'Séances collectives incluses.',
    durationDays: 30,
    price: 30,
    isActive: true,
  },
  {
    id: 3,
    code: 'ABO-1AN',
    name: 'Annuel',
    description: '',
    durationDays: 365,
    price: 120.5,
    isActive: true,
  },
];

describe('SubscriptionPlans', () => {
  let search: ReturnType<typeof vi.fn<SubscriptionService['search']>>;

  async function render(): Promise<ComponentFixture<SubscriptionPlans>> {
    TestBed.configureTestingModule({
      imports: [SubscriptionPlans],
      providers: [
        provideRouter([]),
        {
          provide: SubscriptionService,
          useValue: { search, getById: vi.fn(), create: vi.fn(), update: vi.fn() },
        },
      ],
    });
    const fixture = TestBed.createComponent(SubscriptionPlans);
    await fixture.whenStable();
    return fixture;
  }

  const cards = (fixture: ComponentFixture<SubscriptionPlans>) =>
    Array.from(fixture.nativeElement.querySelectorAll('li'), (card: Element) =>
      (card.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );

  beforeEach(() => {
    search = vi.fn<SubscriptionService['search']>(async () => ({
      items: ACTIVE_PLANS,
      total: ACTIVE_PLANS.length,
    }));
  });

  it('asks only for the active subscriptions', async () => {
    await render();

    expect(search).toHaveBeenCalledWith(expect.objectContaining({ page: 1, activeOnly: true }));
  });

  it('shows each plan with its French formatted price and its duration', async () => {
    const fixture = await render();

    const texts = cards(fixture);
    expect(texts).toHaveLength(2);
    expect(texts[0]).toContain('Mensuel');
    expect(texts[0]).toMatch(/30,00\s€/);
    expect(texts[0]).toContain('30 jours');
    expect(texts[0]).toContain('Séances collectives incluses.');
    expect(texts[1]).toMatch(/120,50\s€/);
    expect(texts[1]).toContain('365 jours');
  });

  it('sends the visitor to the sign-in page from each plan, naming the plan', async () => {
    const fixture = await render();

    const links: HTMLAnchorElement[] = Array.from(fixture.nativeElement.querySelectorAll('li a'));
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/sign-in', '/sign-in']);
    expect(links[1].textContent).toContain('Annuel');
  });

  it('says when no plan is offered', async () => {
    search.mockResolvedValue({ items: [], total: 0 });

    const fixture = await render();

    expect(fixture.nativeElement.textContent).toContain('Aucune formule n’est proposée');
  });

  it('shows an error message when the plans cannot be loaded', async () => {
    search.mockRejectedValue(new Error('offline'));

    const fixture = await render();

    const alert = fixture.nativeElement.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('ne peuvent pas être affichées');
  });
});
