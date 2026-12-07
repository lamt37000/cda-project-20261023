<<<<<<< HEAD
import { computed, Directive, effect, input, output, viewChild } from '@angular/core';
import { ButtonVariants, HlmButton } from '@spartan-ng/helm/button';
import { hlm } from '@spartan-ng/helm/utils';

export type ButtonSize = 'sm' | 'md' | 'lg';

const HLM_SIZES: Record<ButtonSize, ButtonVariants['size']> = {
  sm: 'sm',
  md: 'default',
  lg: 'lg',
};

@Directive({
  host: { '[class]': "fullWidth() ? 'block w-full' : 'inline-block'" },
})
=======
import { computed, Directive, input, output } from '@angular/core';

export type ButtonSize = 'sm' | 'md' | 'lg';

@Directive()
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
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
<<<<<<< HEAD
  /** Variante Spartan (hlmBtn) du bouton dérivé. */
  protected abstract readonly variant: ButtonVariants['variant'];
  /** Classes Tailwind ajoutées à la variante Spartan (couleurs propres au bouton). */
  protected readonly colorClass: string = '';

  private readonly hlmButton = viewChild.required(HlmButton);

  protected readonly isDisabled = computed(() => this.disabled() || this.loading());
  protected readonly displayLabel = computed(() => this.label() ?? this.defaultLabel);
  protected readonly hlmSize = computed(() => HLM_SIZES[this.size()]);

  constructor() {
    effect(() => this.hlmButton().setClass(hlm(this.colorClass, this.fullWidth() && 'w-full')));
  }
=======

  protected readonly isDisabled = computed(() => this.disabled() || this.loading());
  protected readonly displayLabel = computed(() => this.label() ?? this.defaultLabel);
>>>>>>> 40ad132479cf302582d7194225d12079a251234a

  protected onClick(event: MouseEvent): void {
    if (!this.isDisabled()) {
      this.clicked.emit(event);
    }
  }
}
