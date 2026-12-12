import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  ActivationError,
  OnlineSubscriptionService,
} from '../../../services/data/online-subscription/online-subscription.service';
import { Activation } from './activation';

const PROFILE: Record<string, string> = {
  'activation-last-name': 'Durand',
  'activation-first-name': 'Léa',
  'activation-birth-date': '1995-03-20',
  'activation-password': 'motdepasse-de-test',
  'activation-password-confirmation': 'motdepasse-de-test',
};

describe('Activation', () => {
  let getActivation: ReturnType<typeof vi.fn<OnlineSubscriptionService['getActivation']>>;
  let activate: ReturnType<typeof vi.fn<OnlineSubscriptionService['activate']>>;
  let resendActivation: ReturnType<typeof vi.fn<OnlineSubscriptionService['resendActivation']>>;

  beforeEach(() => {
    getActivation = vi.fn<OnlineSubscriptionService['getActivation']>(async () => ({
      email: 'lea@mail.fr',
      subscriptionName: 'Mensuel',
    }));
    activate = vi.fn<OnlineSubscriptionService['activate']>(async () => undefined);
    resendActivation = vi.fn<OnlineSubscriptionService['resendActivation']>(async () => null);
  });

  async function render(token = 'abc'): Promise<ComponentFixture<Activation>> {
    TestBed.configureTestingModule({
      imports: [Activation],
      providers: [
        provideRouter([]),
        {
          provide: OnlineSubscriptionService,
          useValue: { getActivation, activate, resendActivation, checkout: vi.fn() },
        },
      ],
    });
    const fixture = TestBed.createComponent(Activation);
    fixture.componentRef.setInput('token', token);
    await fixture.whenStable();
    return fixture;
  }

  const text = (fixture: ComponentFixture<Activation>) =>
    (fixture.nativeElement.textContent ?? '').replace(/\s+/g, ' ');

  async function fill(fixture: ComponentFixture<Activation>, values: Record<string, string>) {
    for (const [id, value] of Object.entries(values)) {
      const input = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  it('shows the e-mail and the plan of a valid link', async () => {
    const fixture = await render();

    expect(getActivation).toHaveBeenCalledWith('abc');
    expect(text(fixture)).toContain('lea@mail.fr');
    expect(text(fixture)).toContain('Mensuel');
  });

  it('creates the account and invites the member to sign in', async () => {
    const fixture = await render();
    await fill(fixture, PROFILE);

    expect(activate).toHaveBeenCalledWith({
      token: 'abc',
      lastName: 'Durand',
      firstName: 'Léa',
      dateOfBirth: '1995-03-20',
      password: 'motdepasse-de-test',
    });
    expect(text(fixture)).toContain('Votre compte est créé');
    expect(document.activeElement?.textContent?.trim()).toBe('Votre compte est créé');
    expect(fixture.nativeElement.querySelector('a[href="/sign-in"]')).not.toBeNull();
  });

  it('checks the age, the password length and the confirmation before sending', async () => {
    const fixture = await render();
    const tooYoung = `${new Date().getUTCFullYear() - 10}-01-01`;
    await fill(fixture, {
      ...PROFILE,
      'activation-birth-date': tooYoung,
      'activation-password': 'court',
      'activation-password-confirmation': 'autre',
    });

    expect(activate).not.toHaveBeenCalled();
    expect(text(fixture)).toContain('réservée aux personnes de 16 ans et plus');
    expect(text(fixture)).toContain('au moins 8 caractères');
    expect(text(fixture)).toContain('ne sont pas identiques');
  });

  it('explains a refusal from the server', async () => {
    activate.mockRejectedValue(new ActivationError('INVALID_TOKEN'));
    const fixture = await render();
    await fill(fixture, PROFILE);

    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'n’est plus valide',
    );
  });

  it('offers a new link when the link is no longer valid, with the same answer for everyone', async () => {
    getActivation.mockResolvedValue(undefined);
    const fixture = await render();

    expect(text(fixture)).toContain('Ce lien n’est plus valide');
    await fill(fixture, { 'activation-resend-email': 'inconnu@mail.fr' });

    expect(resendActivation).toHaveBeenCalledWith('inconnu@mail.fr');
    expect(text(fixture)).toContain('Si une inscription est en attente pour cette adresse');
    expect(fixture.nativeElement.querySelector('app-simulated-mailbox')).toBeNull();
  });
});
