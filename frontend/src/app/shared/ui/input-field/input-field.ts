import { Component, computed, input, model, output, signal } from '@angular/core';
import { FormValueControl, ValidationError, WithOptionalFieldTree } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideEye, lucideEyeOff } from '@ng-icons/lucide';
import { HlmInput } from '@spartan-ng/helm/input';
import { HlmLabel } from '@spartan-ng/helm/label';

// Types de champs HTML pris en charge
export type InputType =
  | 'text'
  | 'password'
  | 'email'
  | 'search'
  | 'tel'
  | 'url'
  | 'number'
  | 'range'
  | 'date'
  | 'datetime-local'
  | 'month'
  | 'week'
  | 'time'
  | 'checkbox'
  | 'radio'
  | 'color'
  | 'hidden';

// Types de valeurs possibles
export type InputValue = string | number | boolean;

@Component({
  selector: 'app-input-field',
  imports: [HlmInput, HlmLabel, NgIcon],
  providers: [provideIcons({ lucideEye, lucideEyeOff })],
  templateUrl: './input-field.html',
  host: { class: 'flex w-full flex-col gap-2' },
})
export class InputField implements FormValueControl<InputValue> {
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  readonly type = input<InputType>('text');
  readonly placeholder = input('');

  // Valeur du champ
  readonly value = model<InputValue>('');

  readonly touched = input(false);
  readonly invalid = input(false);
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly required = input(false);

  readonly minValue = input<number | string | undefined>();
  readonly maxValue = input<number | string | undefined>();
  readonly stepValue = input<number | string | undefined>();

  readonly minlength = input<number | undefined>();
  readonly maxlength = input<number | undefined>();

  readonly inputPattern = input<string | undefined>();

  readonly autocomplete = input<string | undefined>();
  readonly multiple = input(false);
  readonly accept = input<string | undefined>();

  readonly errors = input<readonly WithOptionalFieldTree<ValidationError>[]>([]);
  readonly touch = output<void>();

  // Affichage en clair d'un mot de passe (bouton « œil »)
  protected readonly passwordVisible = signal(false);
  protected readonly isPassword = computed(() => this.type() === 'password');
  protected readonly inputType = computed(() =>
    this.isPassword() && this.passwordVisible() ? 'text' : this.type(),
  );

  protected updateValue(field: HTMLInputElement): void {
    switch (this.type()) {
      case 'number':
      case 'range':
        this.value.set(field.value === '' ? '' : field.valueAsNumber);
        break;

      case 'checkbox':
        this.value.set(field.checked);
        break;

      default:
        this.value.set(field.value);
        break;
    }
  }
}
