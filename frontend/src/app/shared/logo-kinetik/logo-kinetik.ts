import { Component, computed, input } from '@angular/core';

/** Full Tailwind class names (no concatenation) so Tailwind can detect them. */
const SIZE_CLASSES = {
  tiny: { icon: 'size-[18px]', name: 'text-[11px]' },
  small: { icon: 'size-[25px]', name: 'text-[15px]' },
  medium: { icon: 'size-[36px]', name: 'text-[21px]' },
  large: { icon: 'size-[52px]', name: 'text-[30px]' },
} as const;

@Component({
  selector: 'app-logo-kinetik',
  templateUrl: './logo-kinetik.html',
  host: { class: 'inline-block' },
})
export class LogoKinetik {
  showName = input(true);

  size = input<keyof typeof SIZE_CLASSES>('medium');

  protected readonly sizeClasses = computed(() => SIZE_CLASSES[this.size()]);
}
