import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  input,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import {
  email,
  form,
  FormField,
  minLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCircleAlert } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import {
  ACTIVATION_ERROR_MESSAGES,
  ageOn,
  MINIMUM_AGE,
  SimulatedEmail,
} from '../../../models/online-subscription.models';
import {
  ActivationError,
  OnlineSubscriptionService,
} from '../../../services/data/online-subscription/online-subscription.service';
import { trimmedText } from '../../../shared/ui/form-validators';
import { SaveButton } from '../../../shared/ui/button/save-button/save-button';
import { InputField } from '../../../shared/ui/input-field/input-field';
import { PublicPage } from '../public-page/public-page';
import { SimulatedMailbox } from '../simulated-mailbox/simulated-mailbox';

const PASSWORD_MIN_LENGTH = 8;
const NAME_MAX_LENGTH = 30;

/** "Finish my registration" page, opened from the link received by e-mail after the payment. */
@Component({
  selector: 'app-activation',
  imports: [
    FormField,
    RouterLink,
    HlmButton,
    NgIcon,
    InputField,
    PublicPage,
    SaveButton,
    SimulatedMailbox,
  ],
  providers: [provideIcons({ lucideCheck, lucideCircleAlert })],
  templateUrl: './activation.html',
  host: { class: 'block' },
})
export class Activation {
  private readonly onlineSubscription = inject(OnlineSubscriptionService);
  private readonly injector = inject(Injector);
  private readonly successHeading = viewChild<ElementRef<HTMLElement>>('successHeading');

  /** Query parameter `?token=`. */
  readonly token = input<string>();

  protected readonly passwordMinLength = PASSWORD_MIN_LENGTH;
  protected readonly minimumAge = MINIMUM_AGE;
  protected readonly activation = resource({
    params: () => this.token() ?? '',
    loader: ({ params }) =>
      params ? this.onlineSubscription.getActivation(params) : Promise.resolve(undefined),
  });

  protected readonly profile = signal({
    lastName: '',
    firstName: '',
    dateOfBirth: '',
    password: '',
    passwordConfirmation: '',
  });
  protected readonly profileForm = form(this.profile, (path) => {
    trimmedText(path.lastName, NAME_MAX_LENGTH, 'Le nom');
    trimmedText(path.firstName, NAME_MAX_LENGTH, 'Le prénom');
    required(path.dateOfBirth, { message: 'La date de naissance est obligatoire.' });
    validate(path.dateOfBirth, ({ value }) =>
      value() && ageOn(value(), today()) < MINIMUM_AGE
        ? {
            kind: 'minimumAge',
            message: `L’inscription est réservée aux personnes de ${MINIMUM_AGE} ans et plus.`,
          }
        : undefined,
    );
    required(path.password, { message: 'Choisissez un mot de passe.' });
    minLength(path.password, PASSWORD_MIN_LENGTH, {
      message: `Le mot de passe fait au moins ${PASSWORD_MIN_LENGTH} caractères.`,
    });
    required(path.passwordConfirmation, { message: 'Confirmez le mot de passe.' });
    validate(path.passwordConfirmation, ({ value, valueOf }) =>
      value() && value() !== valueOf(path.password)
        ? { kind: 'mismatch', message: 'Les deux mots de passe ne sont pas identiques.' }
        : undefined,
    );
  });

  protected readonly errorMessage = signal<string | null>(null);
  protected readonly pending = signal(false);
  protected readonly completed = signal(false);

  protected readonly resendRequest = signal({ email: '' });
  protected readonly resendForm = form(this.resendRequest, (path) => {
    required(path.email, { message: 'Saisissez votre adresse e-mail.' });
    email(path.email, { message: 'Saisissez une adresse e-mail valide.' });
  });
  protected readonly resent = signal(false);
  protected readonly resentEmail = signal<SimulatedEmail | null>(null);

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (this.pending()) {
      return;
    }
    this.errorMessage.set(null);
    await submit(this.profileForm, async () => {
      this.pending.set(true);
      try {
        const { lastName, firstName, dateOfBirth, password } = this.profile();
        await this.onlineSubscription.activate({
          token: this.token() ?? '',
          lastName,
          firstName,
          dateOfBirth,
          password,
        });
        this.completed.set(true);
        // The form disappears: move the focus to the success heading.
        afterNextRender(() => this.successHeading()?.nativeElement.focus(), {
          injector: this.injector,
        });
      } catch (error) {
        this.errorMessage.set(
          error instanceof ActivationError
            ? ACTIVATION_ERROR_MESSAGES[error.reason]
            : 'Votre inscription n’a pas pu être enregistrée. Réessayez.',
        );
      } finally {
        this.pending.set(false);
      }
      return undefined;
    });
  }

  protected async onResend(event: Event): Promise<void> {
    event.preventDefault();
    await submit(this.resendForm, async () => {
      this.resentEmail.set(
        await this.onlineSubscription.resendActivation(this.resendRequest().email),
      );
      // Same message whatever the outcome: the page does not tell who is registered.
      this.resent.set(true);
      return undefined;
    });
  }
}

/** Today's date (UTC), ISO `YYYY-MM-DD`. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}
