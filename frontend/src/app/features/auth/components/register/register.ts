import { Component, inject, resource, signal } from '@angular/core';
import {
  email,
  form,
  FormField,
  FormRoot,
  maxLength,
  minLength,
  required,
  validate,
} from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { ageOn, MINIMUM_AGE } from '../../../../models/online-subscription.models';
import { PublicPage } from '../../../../components/public/public-page/public-page';
import { Auth } from '../../../../services/auth/auth';
import { UserService } from '../../../../services/data/user/user.service';
import { SaveButton } from '../../../../shared/ui/button/save-button/save-button';
import { trimmedText } from '../../../../shared/ui/form-validators';
import { InputField } from '../../../../shared/ui/input-field/input-field';
import { EMPTY_REGISTER_FORM } from '../../models/register.models';

@Component({
  selector: 'app-register',
  imports: [FormField, FormRoot, RouterLink, PublicPage, InputField, SaveButton],
  templateUrl: './register.html',
})
export class Register {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly users = inject(UserService);

  protected readonly titles = resource({ loader: () => this.users.getTitles() });
  protected readonly errorMessage = signal('');
  private readonly model = signal(EMPTY_REGISTER_FORM);

  protected readonly registerForm = form(
    this.model,
    (path) => {
      trimmedText(path.lastName, 30, 'Le nom');
      trimmedText(path.firstName, 30, 'Le prénom');
      required(path.dateOfBirth, { message: 'La date de naissance est obligatoire.' });
      validate(path.dateOfBirth, ({ value }) =>
        value() && ageOn(value(), new Date().toISOString().slice(0, 10)) < MINIMUM_AGE
          ? { kind: 'age', message: `Vous devez avoir au moins ${MINIMUM_AGE} ans.` }
          : undefined,
      );
      required(path.email, { message: 'L’e-mail est obligatoire.' });
      email(path.email, { message: 'L’e-mail n’est pas valide.' });
      maxLength(path.email, 128, { message: '128 caractères maximum.' });
      maxLength(path.phone, 16, { message: '16 caractères maximum.' });
      maxLength(path.address.line2, 38, { message: '38 caractères maximum.' });
      maxLength(path.address.line4, 38, { message: '38 caractères maximum.' });
      maxLength(path.address.postalCode, 15, { message: '15 caractères maximum.' });
      maxLength(path.address.city, 38, { message: '38 caractères maximum.' });
      required(path.password, { message: 'Le mot de passe est obligatoire.' });
      minLength(path.password, 8, { message: '8 caractères minimum.' });
      required(path.passwordConfirmation, { message: 'Confirmez le mot de passe.' });
      validate(path.passwordConfirmation, ({ value, valueOf }) =>
        value() === valueOf(path.password)
          ? undefined
          : { kind: 'mismatch', message: 'Les mots de passe sont différents.' },
      );
      required(path.gdprAccepted, { message: 'Votre accord est obligatoire.' });
    },
    { submission: { action: () => this.register() } },
  );

  private async register(): Promise<void> {
    this.errorMessage.set('');
    try {
      if (await this.auth.register(this.model())) {
        await this.router.navigateByUrl('/home');
      } else {
        this.errorMessage.set('Cet e-mail est déjà utilisé.');
      }
    } catch {
      this.errorMessage.set('L’inscription a échoué. Réessayez.');
    }
  }
}
