import { DatePipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import {
  disabled,
  email,
  form,
  FormField,
  hidden,
  maxLength,
  required,
  submit,
} from '@angular/forms/signals';
import { HlmButton } from '@spartan-ng/helm/button';
import {
  EMAIL_TAKEN,
  UserDetails,
  UserSubscription,
  UserTitle,
} from '../../../models/user-list.models';
import { Auth } from '../../../services/auth/auth';
import { UserService } from '../../../services/data/user/user.service';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';
import {
  AddressFields,
  addressOf,
  addressRules,
  emptyAddress,
} from '../address-fields/address-fields';

/** Label shown for each subscription status stored in the database. */
const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Actif',
  PENDING: 'En attente',
  EXPIRED: 'Expiré',
};

/** Badge colors for each status. A status that is not listed gets a neutral gray badge. */
const STATUS_CLASSES: Record<string, string> = {
  ACTIVE: 'bg-success-light text-success',
  PENDING: 'bg-warning-light text-warning',
};

/** The name fields never become editable: only the front desk can change a name. */
const NAME_FIELDS = '#profile-last-name, #profile-first-name';

/** How long the « Modifier » hint stays visible (in milliseconds). */
const HINT_DURATION = 3000;

/**
 * Personal space: the member sees and edits their own details, addresses and subscriptions.
 *
 * The page has two modes:
 * - reading (default): every field is disabled and a « Modifier » button is shown;
 * - editing: fields are enabled (except the name) and « Annuler » / « Enregistrer » are shown.
 */
@Component({
  imports: [DatePipe, FormField, FORM_CONTROLS, AddressFields, HlmButton],
  selector: 'app-profile-page',
  templateUrl: './profile-page.html',
  // A click anywhere on the page: used to show the hint when a field is clicked in reading mode.
  host: { '(click)': 'onPageClick($event)' },
})
export class ProfilePage {
  private readonly auth = inject(Auth);
  private readonly userService = inject(UserService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  // ---- Elements of the template we need to reach from the code ----
  private readonly editButton = viewChild<ElementRef<HTMLButtonElement>>('editButton');
  /** Empty element just above the title bar: when it leaves the screen, the page has scrolled. */
  private readonly topSentinel = viewChild<ElementRef<HTMLElement>>('topSentinel');

  // ---- State of the page ----
  protected readonly loaded = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly editing = signal(false);
  /** True once the page has scrolled: the title bar then gets a shadow. */
  protected readonly scrolled = signal(false);
  /** True while the hint « Cliquez sur Modifier… » is shown. */
  protected readonly editHint = signal(false);
  private editHintTimer?: ReturnType<typeof setTimeout>;
  /** Success message, announced to screen readers. */
  protected readonly notice = signal<string | null>(null);
  /** Error message of a failed save. */
  protected readonly saveError = signal<string | null>(null);

  // ---- Data loaded from the service ----
  protected readonly titles = signal<UserTitle[]>([]);
  protected readonly subscriptions = signal<UserSubscription[]>([]);
  /** The saved person, as last read from the service. The form is filled from it. */
  private readonly details = signal<UserDetails | undefined>(undefined);
  /** PERSONS.id of the signed-in account: the only person this page can read or change. */
  private readonly personId = computed(() => this.auth.user()?.personId);

  // ---- The form ----
  /** Values typed in the form. Select values are strings, converted when saving. */
  protected readonly model = signal({
    titleId: '',
    birthDate: '',
    lastName: '',
    firstName: '',
    email: '',
    phone: '',
    main: emptyAddress(),
    billing: emptyAddress(),
    sameBilling: false,
  });

  protected readonly profileForm = form(this.model, (path) => {
    // Reading mode: nothing can be typed. The name is never editable.
    const readingMode = { when: () => !this.editing() };
    disabled(path.titleId, readingMode);
    disabled(path.birthDate, readingMode);
    disabled(path.email, readingMode);
    disabled(path.phone, readingMode);
    disabled(path.main, readingMode);
    disabled(path.billing, readingMode);
    disabled(path.sameBilling, readingMode);
    disabled(path.lastName);
    disabled(path.firstName);

    // The billing address is hidden when it is the same as the main one: do not validate it.
    hidden(path.billing, { when: ({ valueOf }) => valueOf(path.sameBilling) });

    required(path.email, { message: "L'email est obligatoire." });
    email(path.email, { message: "L'email n'est pas valide." });
    maxLength(path.email, 128, { message: "L'email ne peut pas dépasser 128 caractères." });
    maxLength(path.phone, 16, { message: 'Le téléphone ne peut pas dépasser 16 caractères.' });
    addressRules(path.main);
    addressRules(path.billing);
  });

  constructor() {
    void this.load();
    this.watchScroll();
    this.destroyRef.onDestroy(() => clearTimeout(this.editHintTimer));
  }

  protected statusLabel(status: string): string {
    return STATUS_LABELS[status] ?? status;
  }

  protected statusClass(status: string): string {
    return STATUS_CLASSES[status] ?? 'bg-muted text-muted-foreground';
  }

  /** Reads the person, the titles and the subscriptions, then fills the form. */
  protected async load(): Promise<void> {
    this.loadFailed.set(false);
    try {
      const personId = this.personId();
      if (personId === undefined) {
        throw new Error('No person linked to the signed-in account');
      }
      const [titles, details, subscriptions] = await Promise.all([
        this.userService.getTitles(),
        this.userService.getById(personId),
        this.userService.getSubscriptions(personId),
      ]);
      if (!details) {
        throw new Error(`Person ${personId} not found`);
      }
      this.titles.set(titles);
      this.subscriptions.set(subscriptions);
      this.details.set(details);
      this.fillForm();
      this.loaded.set(true);
    } catch {
      this.loadFailed.set(true);
    }
  }

  /** « Modifier »: switches to editing mode. */
  protected edit(): void {
    this.hideEditHint();
    this.clearMessages();
    this.editing.set(true);
  }

  /** « Annuler »: forgets what was typed and goes back to reading mode. */
  protected cancel(): void {
    this.editing.set(false);
    this.clearMessages();
    this.fillForm();
  }

  /** « Enregistrer »: checks the form, sends it, then goes back to reading mode. */
  protected async save(event: Event): Promise<void> {
    event.preventDefault(); // no page reload
    const personId = this.personId();
    if (personId === undefined) {
      return;
    }
    this.clearMessages();

    // submit() runs the callback only if the form is valid.
    await submit(this.profileForm, async () => {
      const { titleId, birthDate, email, phone, main, billing, sameBilling } = this.model();
      try {
        // The name is not sent: the service keeps the saved one.
        const details = await this.userService.update(personId, {
          titleId: titleId ? Number(titleId) : null,
          birthDate: birthDate || null,
          email,
          phone: phone || null,
          addresses: [
            { type: 'MAIN' as const, ...main },
            { type: 'BILLING' as const, ...(sameBilling ? main : billing) },
          ],
        });
        this.details.set(details);
        // The header of the app shows the name and the e-mail of the session.
        this.auth.updateProfile({
          firstName: details.firstName,
          lastName: details.lastName,
          email: details.email,
        });
        this.fillForm();
        this.editing.set(false);
        this.notice.set('Informations enregistrées.');
      } catch (error) {
        this.saveError.set(
          error instanceof Error && error.message === EMAIL_TAKEN
            ? 'Cette adresse mail est déjà utilisée par un autre compte.'
            : "L'enregistrement a échoué. Réessayez dans un instant.",
        );
      }
    });

    // The form is invalid: put the focus on the first field in error.
    if (this.profileForm().invalid()) {
      this.focusAfterRender('[aria-describedby$="-error"]');
    }
  }

  /**
   * In reading mode, a click on a field cannot type anything: show the hint and
   * highlight « Modifier » instead.
   */
  protected onPageClick(event: MouseEvent): void {
    if (!this.loaded() || this.editing() || !(event.target instanceof Element)) {
      return;
    }
    // Which block was clicked? A field, an address, the select, or a label.
    const clicked = event.target.closest(
      'app-input-field, app-address-fields, [data-field], label',
    );
    if (!clicked) {
      return;
    }
    // The name stays locked even in editing mode, so « Modifier » would not help.
    if (clicked.querySelector(NAME_FIELDS)) {
      return;
    }
    this.showEditHint();
  }

  private showEditHint(): void {
    this.editHint.set(true);
    this.editButton()?.nativeElement.focus();
    clearTimeout(this.editHintTimer);
    this.editHintTimer = setTimeout(() => this.editHint.set(false), HINT_DURATION);
  }

  private hideEditHint(): void {
    clearTimeout(this.editHintTimer);
    this.editHint.set(false);
  }

  /** Sets `scrolled` when the page has scrolled, to show the shadow under the title bar. */
  private watchScroll(): void {
    // The element exists only after the first render.
    afterNextRender(() => {
      const sentinel = this.topSentinel()?.nativeElement;
      // IntersectionObserver is missing in some test environments.
      if (!sentinel || typeof IntersectionObserver === 'undefined') {
        return;
      }
      const observer = new IntersectionObserver(([entry]) =>
        this.scrolled.set(!entry.isIntersecting),
      );
      observer.observe(sentinel);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  private clearMessages(): void {
    this.saveError.set(null);
    this.notice.set(null);
  }

  /** Moves the focus once Angular has updated the page (the element may not exist before). */
  private focusAfterRender(selector: string): void {
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus(), {
      injector: this.injector,
    });
  }

  /** Copies the saved person into the form. */
  private fillForm(): void {
    const details = this.details();
    if (!details) {
      return;
    }
    const main = addressOf(details.addresses, 'MAIN');
    const billing = addressOf(details.addresses, 'BILLING');
    this.model.set({
      titleId: details.titleId ? String(details.titleId) : '',
      birthDate: details.birthDate ?? '',
      lastName: details.lastName,
      firstName: details.firstName,
      email: details.email,
      phone: details.phone ?? '',
      main,
      billing,
      // Same text in both addresses: the checkbox « Identique » starts checked.
      sameBilling: JSON.stringify(main) === JSON.stringify(billing),
    });
  }
}
