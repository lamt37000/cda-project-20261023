import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SimulatedEmail } from '../../../models/online-subscription.models';
import { SimulatedMailbox } from './simulated-mailbox';

describe('SimulatedMailbox', () => {
  async function render(email: SimulatedEmail): Promise<HTMLElement> {
    TestBed.configureTestingModule({ imports: [SimulatedMailbox], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(SimulatedMailbox);
    fixture.componentRef.setInput('email', email);
    fixture.componentRef.setInput('address', 'lea@mail.fr');
    await fixture.whenStable();
    return fixture.nativeElement;
  }

  it('links to the activation page with the token of the e-mail', async () => {
    const element = await render({ kind: 'ACTIVATION', link: '/activation?token=abc' });

    expect(element.textContent).toContain('À : lea@mail.fr');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/activation?token=abc');
  });

  it('invites an existing member to sign in', async () => {
    const element = await render({ kind: 'SIGN_IN' });

    expect(element.querySelector('a')?.getAttribute('href')).toBe('/sign-in');
    expect(element.textContent).toContain('déjà un compte');
  });
});
