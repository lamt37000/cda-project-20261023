import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { HlmLabel } from '@spartan-ng/helm/label';
import { HlmSeparator } from '@spartan-ng/helm/separator';
import { SIGN_IN_ERROR_MESSAGES } from '../../../models/auth.models';
import { Auth } from '../../../services/auth/auth';
import { LogoKinetik } from '../../../shared/logo-kinetik/logo-kinetik';
import { SaveButton } from '../../../shared/ui/button/save-button/save-button';
import { InputField } from '../../../shared/ui/input-field/input-field';

/** Sign-in page (US #34): authenticates a USERS account by its e-mail. */
@Component({
  selector: 'app-sign-in',
  imports: [
    FormField,
    RouterLink,
    HlmButton,
    HlmCheckbox,
    HlmLabel,
    HlmSeparator,
    LogoKinetik,
    InputField,
    SaveButton,
  ],
  templateUrl: './sign-in.html',
  host: { class: 'block' },
})
export class SignIn {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected readonly credentials = signal({ email: '', password: '' });
  protected readonly signInForm = form(this.credentials, (path) => {
    required(path.email, { message: 'Saisissez votre adresse e-mail.' });
    email(path.email, { message: 'Saisissez une adresse e-mail valide.' });
    required(path.password, { message: 'Saisissez votre mot de passe.' });
  });

  protected readonly remember = signal(false);
  protected readonly pending = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.pending()) {
      return;
    }
    this.errorMessage.set(null);
    await submit(this.signInForm, async () => {
      this.pending.set(true);
      try {
        const { email, password } = this.credentials();
        const result = await this.auth.signIn(email, password, this.remember());
        if (result.ok) {
          // The profile routes (canMatch) pick the space matching the account's roles.
          await this.router.navigateByUrl('/');
        } else {
          this.errorMessage.set(SIGN_IN_ERROR_MESSAGES[result.reason]);
          // Empty the password without flagging it as a missing required field.
          this.signInForm.password().reset('');
        }
      } finally {
        this.pending.set(false);
      }
      return undefined;
    });
  }
}
