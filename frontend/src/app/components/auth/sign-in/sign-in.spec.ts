import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { SignInResult } from '../../../models/auth.models';
import { Auth } from '../../../services/auth/auth';
import { SignIn } from './sign-in';

describe('SignIn', () => {
  let fixture: ComponentFixture<SignIn>;
  let element: HTMLElement;
  let signIn: ReturnType<typeof vi.fn<(...args: unknown[]) => Promise<SignInResult>>>;

  const type = (id: string, value: string) => {
    const input = element.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };

  const submitForm = async () => {
    await fixture.whenStable(); // renders the typed values, as the browser does after each input
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    signIn = vi.fn();
    await TestBed.configureTestingModule({
      imports: [SignIn],
      providers: [provideRouter([]), { provide: Auth, useValue: { signIn } }],
    }).compileComponents();

    fixture = TestBed.createComponent(SignIn);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('shows the sign-in form with the forgotten password link', () => {
    expect(element.querySelector('h1')?.textContent).toContain('Connexion');
    expect(element.querySelector('#sign-in-email')).not.toBeNull();
    expect(element.querySelector('#sign-in-password')?.getAttribute('type')).toBe('password');
    const link = element.querySelector('a[href="/forgot-password"]');
    expect(link?.textContent).toContain('Mot de passe oublié ?');
    expect(element.querySelector('button[type="submit"]')?.textContent).toContain('Se connecter');
  });

  it('does not call the service while the form is invalid', async () => {
    await submitForm();

    expect(signIn).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Saisissez votre adresse e-mail.');
  });

  it('signs in and opens the user space', async () => {
    signIn.mockResolvedValue({
      ok: true,
      user: {
        id: 1,
        personId: 1,
        firstName: 'Jean',
        lastName: 'Dupont',
        email: 'jean.dupont@mail.fr',
        roles: ['MEMBER'],
      },
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    type('sign-in-email', 'jean.dupont@mail.fr');
    type('sign-in-password', 'Kinetik2026!');
    await submitForm();

    expect(signIn).toHaveBeenCalledWith('jean.dupont@mail.fr', 'Kinetik2026!', false);
    expect(navigate).toHaveBeenCalledWith('/');
  });

  it('shows a generic error and clears the password on failure', async () => {
    signIn.mockResolvedValue({ ok: false, reason: 'INVALID_CREDENTIALS' });

    type('sign-in-email', 'jean.dupont@mail.fr');
    type('sign-in-password', 'wrong');
    await submitForm();
    await fixture.whenStable();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'E-mail ou mot de passe incorrect.',
    );
    expect(element.querySelector<HTMLInputElement>('#sign-in-password')?.value).toBe('');
  });
});
