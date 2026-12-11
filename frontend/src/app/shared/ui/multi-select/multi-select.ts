import { OverlayContainer } from '@angular/cdk/overlay';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideX } from '@ng-icons/lucide';
import { BrnComboboxMultiple, BrnComboboxPopoverTrigger } from '@spartan-ng/brain/combobox';
import { HlmComboboxImports } from '@spartan-ng/helm/combobox';
import { HlmLabel } from '@spartan-ng/helm/label';

/**
 * Drop-down list where several options can be chosen, with a search field.
 * Built on the spartan combobox (multiple mode).
 *
 * ```html
 * <app-multi-select
 *   inputId="courses-tags"
 *   label="Filtrer par type"
 *   placeholder="Tous les types"
 *   [options]="tags"
 *   [(value)]="selectedTags"
 * />
 * ```
 *
 * The chosen options are shown as chips; type in the field to filter the list,
 * Backspace or the ✕ of a chip removes it.
 */
@Component({
  selector: 'app-multi-select',
  imports: [HlmComboboxImports, HlmLabel, NgIcon],
  providers: [provideIcons({ lucideX })],
  templateUrl: './multi-select.html',
  host: { class: 'flex flex-col gap-2' },
})
export class MultiSelect {
  /** Id of the search field, linked to the label. */
  readonly inputId = input.required<string>();
  readonly label = input.required<string>();
  /** `true`: the label is only read by screen readers, e.g. for a filter next to a search field. */
  readonly hideLabel = input(true, { transform: booleanAttribute });
  /** Text shown while nothing is chosen. */
  readonly placeholder = input('');
  readonly options = input.required<readonly string[]>();
  /** Tailwind classes of the chip of an option, e.g. its badge colors. */
  readonly optionClass = input<(option: string) => string>(() => 'bg-muted text-foreground');
  readonly emptyMessage = input('Aucun résultat.');

  /** The chosen options. */
  readonly value = model<string[]>([]);

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  /** Element where the CDK adds the drop-down lists (at the end of `<body>` by default). */
  private readonly overlayContainer = inject(OverlayContainer);
  private readonly combobox = viewChild.required(BrnComboboxMultiple);
  private readonly listTrigger = viewChild.required(BrnComboboxPopoverTrigger);

  /** `true` between the mouse press on the field and the end of the click. */
  private pressed = false;

  constructor() {
    this.listenFirst('keydown', (event) => this.keepOptionsOnEscape(event as KeyboardEvent));
    this.listenFirst('pointerdown', (event) => this.onPress(event));
    this.listenFirst('focusin', (event) => this.onFocus(event));
    this.listenFirst('click', () => (this.pressed = false));
    // The dialog is about to be removed from the page: give the lists back to the page.
    inject(DestroyRef).onDestroy(() => this.putListsIn(this.document.body));
    // By default a click in the field opens the list, and a second click closes it.
    // Here a click only opens it (the list may already be open, see `onFocus`).
    afterNextRender(() => this.listTrigger().closeOnTriggerClick.set(false));
  }

  /** Listens to an event of the field before spartan does ("capture" phase). */
  private listenFirst(type: string, listener: (event: Event) => void): void {
    this.host.addEventListener(type, listener, { capture: true });
  }

  private onPress(event: Event): void {
    this.putListsInDialog();
    // A press on the ✕ of a chip must not open the list.
    this.pressed = !(event.target as HTMLElement).closest('button');
  }

  /**
   * Gets the list ready for the keyboard (Tab key), and opens it when a mouse press gave the
   * focus to the search field.
   *
   * Spartan waits for the "click", which is not enough: when the field gets the focus, another
   * field may lose it and show its error message (e.g. "Le code est obligatoire."). The form then
   * moves down between the press and the release of the mouse button: the browser sends the click
   * to another element, and the list does not open.
   */
  private onFocus(event: Event): void {
    this.putListsInDialog();
    if (this.pressed && (event.target as HTMLElement).id === this.inputId()) {
      this.combobox().open();
    }
  }

  /**
   * When the list is closed, spartan removes ALL the chosen options on Escape: too easy to lose
   * them, e.g. in a dialog where Escape is used to close it. So Escape only closes the list or
   * the dialog.
   */
  private keepOptionsOnEscape(event: KeyboardEvent): void {
    const input = event.target as HTMLElement;
    if (event.key === 'Escape' && input.getAttribute('aria-expanded') !== 'true') {
      event.stopPropagation();
    }
  }

  /**
   * While a modal `<dialog>` is open, everything outside of it can't be clicked: the list
   * would be visible but unusable. So, before the list opens, its container is moved into the
   * dialog of the field (or back to the page when the field is not in a dialog).
   */
  private putListsInDialog(): void {
    this.putListsIn(this.host.closest('dialog') ?? this.document.body);
  }

  private putListsIn(parent: HTMLElement): void {
    const container = this.overlayContainer.getContainerElement();
    if (container.parentElement !== parent) {
      parent.appendChild(container);
    }
  }

  /** Removes an option from the chosen ones (✕ of its chip). */
  protected remove(option: string): void {
    this.value.update((options) => options.filter((chosen) => chosen !== option));
  }
}
