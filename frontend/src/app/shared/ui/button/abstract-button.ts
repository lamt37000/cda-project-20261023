import { computed, Directive, input, output } from '@angular/core';

export type ButtonSize = 'sm' | 'md' | 'lg';

@Directive()
export abstract class AbstractButton {
  label = input<string>();
  disabled = input(false);
  loading = input(false);
  type = input<'button' | 'submit' | 'reset'>('button');
  size = input<ButtonSize>('md');
  fullWidth = input(false);
  ariaLabel = input<string>();

  clicked = output<MouseEvent>();

  /** Texte affiché si aucun label n'est fourni : défini par chaque bouton dérivé. */
  protected abstract readonly defaultLabel: string;

  protected readonly isDisabled = computed(() => this.disabled() || this.loading());
  protected readonly displayLabel = computed(() => this.label() ?? this.defaultLabel);

  protected onClick(event: MouseEvent): void {
    if (!this.isDisabled()) {
      this.clicked.emit(event);
    }
  }
}
