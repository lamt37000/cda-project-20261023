import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subscription } from '../../../models/subscription.models';
import { OnlineSubscriptionService } from '../../../services/data/online-subscription/online-subscription.service';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';
import { Subscribe } from './subscribe';

const PLAN: Subscription = {
  id: 1,
  code: 'ABO-Mois',
  name: 'Mensuel',
  description: '',
  durationDays: 30,
  price: 30,
  isActive: true,
};

describe('Subscribe', () => {
  let getById: ReturnType<typeof vi.fn<SubscriptionService['getById']>>;
  let checkout: ReturnType<typeof vi.fn<OnlineSubscriptionService['checkout']>>;
  let resendActivation: ReturnType<typeof vi.fn<OnlineSubscriptionService['resendActivation']>>;

  beforeEach(() => {
    getById = vi.fn<SubscriptionService['getById']>(async () => PLAN);
    checkout = vi.fn<OnlineSubscriptionService['checkout']>(async ({ email }) => ({
      email,
      paymentReference: 'SIM-1',
      simulatedEmail: { kind: 'ACTIVATION', link: '/activation?token=abc' },
    }));
    resendActivation = vi.fn<OnlineSubscriptionService['resendActivation']>(async () => null);
  });

  async function render(subscriptionId = '1'): Promise<ComponentFixture<Subscribe>> {
    TestBed.configureTestingModule({
      imports: [Subscribe],
      providers: [
        provideRouter([]),
        { provide: SubscriptionService, useValue: { getById } },
        {
          provide: OnlineSubscriptionService,
          useValue: { checkout, resendActivation, getActivation: vi.fn(), activate: vi.fn() },
        },
      ],
    });
    const fixture = TestBed.createComponent(Subscribe);
    fixture.componentRef.setInput('subscriptionId', subscriptionId);
    await fixture.whenStable();
    return fixture;
  }

  const text = (fixture: ComponentFixture<Subscribe>) =>
    (fixture.nativeElement.textContent ?? '').replace(/\s+/g, ' ');

  async function fillAndContinue(fixture: ComponentFixture<Subscribe>, email: string) {
    const element: HTMLElement = fixture.nativeElement;
    const input = element.querySelector<HTMLInputElement>('#subscribe-email')!;
    input.value = email;
    input.dispatchEvent(new Event('input'));
    element.querySelector<HTMLInputElement>('#subscribe-adult')!.click();
    element.querySelector<HTMLInputElement>('#subscribe-terms')!.click();
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  function button(fixture: ComponentFixture<Subscribe>, label: string): HTMLButtonElement {
    const found = Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('button'),
    ).find((candidate) => candidate.textContent?.includes(label));
    if (!found) {
      throw new Error(`No button "${label}"`);
    }
    return found;
  }

  it('shows the chosen plan', async () => {
    const fixture = await render();

    expect(getById).toHaveBeenCalledWith(1);
    expect(text(fixture)).toMatch(/Mensuel 30\s€ · 30 jours/);
  });

  it('refuses a plan that is not offered', async () => {
    getById.mockResolvedValue({ ...PLAN, isActive: false });
    const fixture = await render();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'n’est pas disponible',
    );
    expect(fixture.nativeElement.querySelector('form')).toBeNull();
  });

  it('requires a valid e-mail, the minimum age and the terms before the payment', async () => {
    const fixture = await render();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(text(fixture)).toContain('Saisissez votre adresse e-mail.');
    expect(text(fixture)).toContain('réservé aux 16 ans et plus');
    expect(text(fixture)).toContain('Acceptez les conditions');
    expect(text(fixture)).not.toContain('Paiement');
  });

  it('shows the e-mail and the amount on the payment step, without any card field', async () => {
    const fixture = await render();
    await fillAndContinue(fixture, 'lea@mail.fr');

    expect(text(fixture)).toContain('lea@mail.fr');
    expect(text(fixture)).toMatch(/Payer 30\s€/);
    expect(fixture.nativeElement.querySelectorAll('input')).toHaveLength(0);
    expect(document.activeElement?.textContent).toContain('2. Paiement');
  });

  it('pays, then shows the confirmation and the simulated e-mail with the activation link', async () => {
    const fixture = await render();
    await fillAndContinue(fixture, 'lea@mail.fr');
    button(fixture, 'Payer').click();
    await fixture.whenStable();

    expect(checkout).toHaveBeenCalledWith({ subscriptionId: 1, email: 'lea@mail.fr' });
    expect(text(fixture)).toContain('Paiement confirmé');
    expect(text(fixture)).toContain('SIM-1');
    const link = fixture.nativeElement.querySelector('app-simulated-mailbox a');
    expect(link.getAttribute('href')).toBe('/activation?token=abc');
  });

  it('goes back to the form when the payment is cancelled, without paying', async () => {
    const fixture = await render();
    await fillAndContinue(fixture, 'lea@mail.fr');
    button(fixture, 'Annuler').click();
    await fixture.whenStable();

    expect(checkout).not.toHaveBeenCalled();
    expect(text(fixture)).toContain('Paiement annulé');
    expect(fixture.nativeElement.querySelector('#subscribe-email')).not.toBeNull();
  });

  it('gives the same answer when the e-mail is sent again, whatever the outcome', async () => {
    const fixture = await render();
    await fillAndContinue(fixture, 'lea@mail.fr');
    button(fixture, 'Payer').click();
    await fixture.whenStable();
    button(fixture, 'Renvoyer').click();
    await fixture.whenStable();

    expect(resendActivation).toHaveBeenCalledWith('lea@mail.fr');
    expect(text(fixture)).toContain('Si une inscription est en attente pour cette adresse');
  });
});
