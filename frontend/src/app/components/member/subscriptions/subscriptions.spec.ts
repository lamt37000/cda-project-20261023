import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Auth } from '../../../services/auth/auth';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';
import { UserService } from '../../../services/data/user/user.service';
import { MemberSubscriptions } from './subscriptions';

const PLANS = [
  {
    id: 1,
    code: 'M',
    name: 'Mensuel',
    description: '',
    durationDays: 30,
    price: 30,
    isActive: true,
  },
  {
    id: 3,
    code: 'A',
    name: 'Annuel',
    description: '',
    durationDays: 365,
    price: 289,
    isActive: true,
  },
];

describe('MemberSubscriptions', () => {
  async function render(endDate: string, startDate = '2000-01-01', name = 'Mensuel') {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: { user: () => ({ personId: 1 }) } },
        {
          provide: SubscriptionService,
          useValue: { search: async () => ({ items: PLANS, total: PLANS.length }) },
        },
        {
          provide: UserService,
          useValue: {
            getSubscriptions: async () => [{ id: 1, name, startDate, endDate, status: 'ACTIVE' }],
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(MemberSubscriptions);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  const cards = (element: HTMLElement) =>
    Array.from(element.querySelectorAll('ul[aria-label] > li'), (card) =>
      card.textContent!.replace(/\s+/g, ' '),
    );

  it('marks the current plan and recommends the longer one', async () => {
    const [monthly, yearly] = cards(await render('2999-01-31', '2999-01-01'));

    expect(monthly).toContain('Votre formule actuelle');
    expect(monthly).toContain('Actif jusqu’au 31 janvier 2999');
    expect(monthly).not.toContain('S’abonner');
    expect(yearly).toContain('Conseillé pour vous');
    expect(yearly).toContain('Passer à cette formule');
  });

  it('recommends nothing shorter to a yearly subscriber', async () => {
    const element = await render('3000-01-01', '2999-01-01', 'Annuel');

    expect(element.textContent).toContain('Votre formule actuelle');
    expect(element.textContent).not.toContain('Conseillé pour vous');
  });

  it('keeps the plain cards once the subscription has ended', async () => {
    const element = await render('2000-01-31');

    expect(element.textContent).toContain('Meilleur prix au mois');
    expect(element.textContent).not.toContain('Votre formule actuelle');
  });
});
