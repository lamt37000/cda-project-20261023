import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Full Tailwind class names (no concatenation) so Tailwind can detect them. */
const SIZE_CLASSES = {
  small: 'size-[32px] text-[12px]',
  medium: 'size-[48px] text-[16px]',
} as const;

@Component({
  imports: [RouterLink],
  selector: 'app-user-tag',
  templateUrl: './user-tag.html',
  host: { class: 'inline-flex items-center' },
})
export class UserTag {
  readonly firstName = input.required<string>();
  readonly lastName = input.required<string>();
  /** Profile shown under the name (e.g. 'Patron'). */
  readonly role = input('');

  readonly showName = input(true);
  readonly showRole = input(true);
  /** Any CSS color for the initials (e.g. 'var(--kinetik-green)', '#fff'). */
  readonly initialsColor = input('var(--kinetik-lime)');
  readonly size = input<keyof typeof SIZE_CLASSES>('medium');

  protected readonly sizeClasses = computed(() => SIZE_CLASSES[this.size()]);
  protected readonly fullName = computed(() => `${this.firstName()} ${this.lastName()}`.trim());
  protected readonly initials = computed(() =>
    (this.firstName().charAt(0) + this.lastName().charAt(0)).toUpperCase(),
  );
}
