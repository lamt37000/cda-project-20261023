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

const PLAN_CARDS = 'ul[aria-label="Formules d’abonnement"] > li';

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
    Array.from(fixture.nativeElement.querySelectorAll(PLAN_CARDS), (card: Element) =>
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

  it('shows each plan with its French formatted price, its months and its exact duration', async () => {
    const fixture = await render();

    const texts = cards(fixture);
    expect(texts).toHaveLength(2);
    expect(texts[0]).toMatch(/^Mensuel 30\s€ \/ mois/);
    expect(texts[0]).toContain('Séances collectives incluses.');
    expect(texts[0]).toContain('Valable 30 jours');
    expect(texts[1]).toMatch(/120,50\s€ \/ 12 mois/);
    expect(texts[1]).toContain('Valable 365 jours');
  });

  it('shows the price per month only for plans longer than a month', async () => {
    const fixture = await render();

    const texts = cards(fixture);
    expect(texts[0]).not.toContain('soit');
    expect(texts[1]).toMatch(/soit 10,04\s€\/mois/);
  });

  it('tells what a longer plan saves against the shortest one, and nothing on the shortest', async () => {
    const fixture = await render();
    const [monthly, yearly] = cards(fixture);

    // 12 × 30 € = 360 € against 120,50 €: 239,50 € saved, i.e. 67 %.
    expect(yearly).toMatch(
      /Vous économisez 239,50\s€ \(67\s%\) par rapport à 12 mois au tarif Mensuel\./,
    );
    expect(yearly).toMatch(/−67\s%/);
    expect(monthly).not.toContain('économisez');
  });

  it('highlights only the plan with the strictly lowest price per month', async () => {
    const fixture = await render();

    const badges = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll(PLAN_CARDS)).map(
      (card) => card.textContent?.includes('Meilleur prix au mois'),
    );
    expect(badges).toEqual([false, true]);
  });

  it('highlights no plan when the best price per month is a tie', async () => {
    search.mockResolvedValue({
      items: [ACTIVE_PLANS[0], { ...ACTIVE_PLANS[1], durationDays: 90, price: 90 }],
      total: 2,
    });

    const fixture = await render();

    expect(fixture.nativeElement.textContent).not.toContain('Meilleur prix au mois');
  });

  it('highlights no plan when only one is offered', async () => {
    search.mockResolvedValue({ items: [ACTIVE_PLANS[0]], total: 1 });

    const fixture = await render();

    expect(fixture.nativeElement.textContent).not.toContain('Meilleur prix au mois');
  });

  it('links each plan to its online subscription, with a name for screen readers', async () => {
    const fixture = await render();

    const links: HTMLAnchorElement[] = Array.from(fixture.nativeElement.querySelectorAll('li a'));
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/subscribe/1',
      '/subscribe/3',
    ]);
    expect(links[0].getAttribute('aria-label')).toBe('S’abonner à la formule Mensuel');
    // The highlighted card is dark: its button needs the lime focus outline
    expect(links[1].classList).toContain('focus-visible:outline-brand-lime');
    expect(fixture.nativeElement.textContent).toContain('Paiement en ligne avec votre seul e-mail');
    expect(fixture.nativeElement.textContent).not.toContain('sécurisé');
  });

  it('shows the codes and keeps the subscribe links for a member', async () => {
    const fixture = await render();
    fixture.componentRef.setInput('member', true);
    await fixture.whenStable();

    expect(cards(fixture)[0]).toContain('Code : ABO-Mois');
    expect(fixture.nativeElement.querySelectorAll('li a')).toHaveLength(2);
    expect(fixture.nativeElement.textContent).not.toContain('Paiement en ligne');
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
