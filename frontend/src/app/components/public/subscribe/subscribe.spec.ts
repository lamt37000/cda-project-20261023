import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Subscription } from '../../../models/subscription.models';
import { OnlineSubscriptionService } from '../../../services/data/online-subscription/online-subscription.service';
import { SubscriptionService } from '../../../services/data/subscription/subscription.service';
import { Auth } from '../../../services/auth/auth';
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
const YEARLY: Subscription = { ...PLAN, id: 3, name: 'Annuel', durationDays: 365, price: 120 };

describe('Subscribe', () => {
  let getById: ReturnType<typeof vi.fn<SubscriptionService['getById']>>;
  let search: ReturnType<typeof vi.fn<SubscriptionService['search']>>;
  let checkout: ReturnType<typeof vi.fn<OnlineSubscriptionService['checkout']>>;
  let resendActivation: ReturnType<typeof vi.fn<OnlineSubscriptionService['resendActivation']>>;

  beforeEach(() => {
    getById = vi.fn<SubscriptionService['getById']>(async () => PLAN);
    search = vi.fn<SubscriptionService['search']>(async () => ({
      items: [PLAN, YEARLY],
      total: 2,
    }));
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
        { provide: SubscriptionService, useValue: { getById, search } },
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

  it('takes a signed-in member straight to the payment with their e-mail', async () => {
    TestBed.overrideProvider(Auth, { useValue: { user: () => ({ email: 'jean@mail.fr' }) } });
    const fixture = await render();

    expect(fixture.nativeElement.querySelector('#subscribe-email')).toBeNull();
    button(fixture, 'Payer').click();
    await fixture.whenStable();

    expect(checkout).toHaveBeenCalledWith({ subscriptionId: 1, email: 'jean@mail.fr' });
    expect(text(fixture)).toContain('Votre abonnement est actif');
    expect(fixture.nativeElement.querySelector('app-simulated-mailbox')).toBeNull();
  });

  it('shows the chosen plan', async () => {
    const fixture = await render();

    expect(getById).toHaveBeenCalledWith(1);
    const summary = fixture.nativeElement.querySelector('aside[aria-labelledby="recap-title"]');
    const summaryText = summary.textContent.replace(/\s+/g, ' ');
    expect(summaryText).toContain('Mensuel');
    expect(summaryText).toMatch(/30\s€ \/ mois/);
    expect(summaryText).toContain('Valable 30 jours');
    expect(summaryText).not.toContain('soit');
    expect(summaryText).not.toContain('économisez');
  });

  it('shows a long plan as on the landing page: months and price per month', async () => {
    getById.mockResolvedValue(YEARLY);
    const fixture = await render('3');

    const summary = fixture.nativeElement.querySelector('aside[aria-labelledby="recap-title"]');
    const summaryText = summary.textContent.replace(/\s+/g, ' ');
    expect(summaryText).toMatch(/120\s€ \/ 12 mois/);
    expect(summaryText).toMatch(/soit 10\s€\/mois/);
    expect(summaryText).toMatch(
      /Vous économisez 240\s€ \(67\s%\) par rapport à 12 mois au tarif Mensuel\./,
    );
    expect(search).toHaveBeenCalledWith({ page: 1, pageSize: 20, activeOnly: true });
  });

  it('shows the current step in the step indicator', async () => {
    const fixture = await render();
    const current = () =>
      fixture.nativeElement.querySelector(
        'ol[aria-label="Étapes de l’abonnement"] [aria-current="step"]',
      ).textContent;

    expect(current()).toContain('Vos coordonnées');
    await fillAndContinue(fixture, 'lea@mail.fr');
    expect(current()).toContain('Paiement');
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
    expect(fixture.nativeElement.querySelector('#subscribe-email')).not.toBeNull();
  });

  it('moves the focus to the first invalid field and marks the checkboxes as invalid', async () => {
    const fixture = await render();
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(document.activeElement?.id).toBe('subscribe-email');
    for (const id of ['subscribe-adult', 'subscribe-terms']) {
      const checkbox = fixture.nativeElement.querySelector(`#${id}`);
      expect(checkbox.getAttribute('aria-invalid')).toBe('true');
      expect(checkbox.getAttribute('aria-describedby')).toBe(`${id}-error`);
    }
  });

  it('shows the e-mail and the amount on the payment step, without any card field', async () => {
    const fixture = await render();
    await fillAndContinue(fixture, 'lea@mail.fr');

    expect(text(fixture)).toContain('lea@mail.fr');
    expect(text(fixture)).toMatch(/Payer 30\s€/);
    expect(fixture.nativeElement.querySelectorAll('input')).toHaveLength(0);
    expect(document.activeElement?.textContent?.trim()).toBe('Paiement');
  });

  it('keeps the pay button focusable while the payment is in progress', async () => {
    let finish!: () => void;
    checkout.mockImplementation(
      ({ email }) =>
        new Promise((resolve) => {
          finish = () =>
            resolve({ email, paymentReference: 'SIM-1', simulatedEmail: { kind: 'SIGN_IN' } });
        }),
    );
    const fixture = await render();
    await fillAndContinue(fixture, 'lea@mail.fr');
    const pay = button(fixture, 'Payer');
    pay.focus();
    pay.click();
    await fixture.whenStable();

    expect(pay.disabled).toBe(false);
    expect(pay.getAttribute('aria-disabled')).toBe('true');
    expect(pay.textContent).toContain('Paiement en cours');
    expect(document.activeElement).toBe(pay);
    pay.click();
    expect(checkout).toHaveBeenCalledTimes(1);

    finish();
    await fixture.whenStable();
    expect(text(fixture)).toContain('Paiement confirmé');
  });

  it('shows a payment failure as an error', async () => {
    checkout.mockRejectedValue(new Error('refused'));
    const fixture = await render();
    await fillAndContinue(fixture, 'lea@mail.fr');
    button(fixture, 'Payer').click();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'aucun montant n’a été prélevé',
    );
  });

  it('goes back to the e-mail from the payment step', async () => {
    const fixture = await render();
    await fillAndContinue(fixture, 'lea@mail.fr');
    button(fixture, 'Modifier').click();
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector<HTMLInputElement>('#subscribe-email')?.value).toBe('lea@mail.fr');
    expect(fixture.nativeElement.querySelector('[role="status"], [role="alert"]')).toBeNull();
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
    expect(fixture.nativeElement.querySelector('[role="status"]').textContent).toContain(
      'Paiement annulé',
    );
    expect(fixture.nativeElement.querySelector('#subscribe-email')).not.toBeNull();
    // The focused step heading is described by the notice, so that it is read with it.
    expect(document.activeElement?.getAttribute('aria-describedby')).toBe('subscribe-notice');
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
