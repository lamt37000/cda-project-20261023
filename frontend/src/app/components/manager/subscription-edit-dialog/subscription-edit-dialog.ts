import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  form,
  FormField,
  max,
  min,
  required,
  SchemaPath,
  submit,
  validate,
} from '@angular/forms/signals';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';
import { Subscription } from '../../../models/subscription.models';
import {
  DuplicateSubscriptionCodeError,
  SubscriptionService,
} from '../../../services/data/subscription/subscription.service';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';

/** Highest price of the `decimal(10,2)` column. */
const MAX_PRICE = 99_999_999.99;

type SubscriptionForm = {
  code: string;
  name: string;
  description: string;
  durationDays: number | null;
  price: number | null;
  isActive: boolean;
};

function toForm(subscription: Subscription | undefined): SubscriptionForm {
  if (!subscription) {
    return {
      code: '',
      name: '',
      description: '',
      durationDays: null,
      price: null,
      isActive: true,
    };
  }
  const { code, name, description, durationDays, price, isActive } = subscription;
  return { code, name, description, durationDays, price, isActive };
}

/** Required and at most `maxLength` characters, spaces around the text ignored. */
function trimmedText(path: SchemaPath<string>, maxLength: number, label: string): void {
  required(path, { message: `${label} est obligatoire.` });
  validate(path, ({ value }) => {
    const text = value().trim();
    if (value() !== '' && text === '') {
      return { kind: 'required', message: `${label} est obligatoire.` };
    }
    return text.length > maxLength
      ? { kind: 'maxLength', message: `${label} fait ${maxLength} caractères maximum.` }
      : undefined;
  });
}

/** Create (no `subscription`) or edit a subscription in a modal dialog. */
@Component({
  selector: 'app-subscription-edit-dialog',
  imports: [FormField, FORM_CONTROLS, HlmInput, HlmLabel],
  templateUrl: './subscription-edit-dialog.html',
})
export class SubscriptionEditDialog {
  readonly subscription = input<Subscription>();
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly subscriptionService = inject(SubscriptionService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly saveError = signal<string | null>(null);
  protected readonly model = linkedSignal(() => toForm(this.subscription()));
  protected readonly subscriptionForm = form(this.model, (path) => {
    trimmedText(path.code, 10, 'Le code');
    trimmedText(path.name, 50, 'Le libellé');
    required(path.durationDays, { message: 'La durée est obligatoire.' });
    min(path.durationDays, 1, { message: "La durée est d'au moins 1 jour." });
    validate(path.durationDays, ({ value }) =>
      value() === null || Number.isInteger(value())
        ? undefined
        : { kind: 'integer', message: 'La durée est un nombre entier de jours.' },
    );
    required(path.price, { message: 'Le prix est obligatoire.' });
    min(path.price, 0, { message: 'Le prix ne peut pas être négatif.' });
    max(path.price, MAX_PRICE, { message: 'Le prix est trop élevé.' });
    validate(path.price, ({ value }) => {
      const price = value();
      return price === null || Number.isInteger(Math.round(price * 100 * 1e6) / 1e6)
        ? undefined
        : { kind: 'cents', message: 'Le prix a au plus 2 décimales.' };
    });
  });

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(null);
    await submit(this.subscriptionForm, async () => {
      const { code, name, description, durationDays, price, isActive } = this.model();
      // The validators make both numbers required.
      const data = {
        code: code.trim(),
        name: name.trim(),
        description: description.trim(),
        durationDays: durationDays as number,
        price: price as number,
        isActive,
      };
      const subscription = this.subscription();
      try {
        if (subscription) {
          await this.subscriptionService.update(subscription.id, data);
        } else {
          await this.subscriptionService.create(data);
        }
        this.saved.emit();
        this.close();
      } catch (error) {
        this.saveError.set(
          error instanceof DuplicateSubscriptionCodeError
            ? 'Ce code est déjà utilisé par un autre abonnement.'
            : "L'enregistrement a échoué.",
        );
      }
    });
  }
}
