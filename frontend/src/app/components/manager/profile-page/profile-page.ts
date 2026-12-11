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

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Actif',
  PENDING: 'En attente',
  EXPIRED: 'Expiré',
};

const STATUS_CLASSES: Record<string, string> = {
  ACTIVE: 'bg-success-light text-success',
  PENDING: 'bg-warning-light text-warning',
};

const NAME_FIELDS = '#profile-last-name, #profile-first-name';

const HINT_DURATION = 3000;

@Component({
  imports: [DatePipe, FormField, FORM_CONTROLS, AddressFields, HlmButton],
  selector: 'app-profile-page',
  templateUrl: './profile-page.html',
  host: { '(click)': 'onPageClick($event)' },
})
export class ProfilePage {
  private readonly auth = inject(Auth);
  private readonly userService = inject(UserService);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly editButton = viewChild<ElementRef<HTMLButtonElement>>('editButton');
  private readonly topSentinel = viewChild<ElementRef<HTMLElement>>('topSentinel');

  protected readonly loaded = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly editing = signal(false);
  protected readonly scrolled = signal(false);
  protected readonly editHint = signal(false);
  private editHintTimer?: ReturnType<typeof setTimeout>;
  protected readonly notice = signal<string | null>(null);
  protected readonly saveError = signal<string | null>(null);

  protected readonly titles = signal<UserTitle[]>([]);
  protected readonly subscriptions = signal<UserSubscription[]>([]);
  private readonly details = signal<UserDetails | undefined>(undefined);
  private readonly personId = computed(() => this.auth.user()?.personId);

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

  protected edit(): void {
    this.hideEditHint();
    this.clearMessages();
    this.editing.set(true);
  }

  protected cancel(): void {
    this.editing.set(false);
    this.clearMessages();
    this.fillForm();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const personId = this.personId();
    if (personId === undefined) {
      return;
    }
    this.clearMessages();

    await submit(this.profileForm, async () => {
      const { titleId, birthDate, email, phone, main, billing, sameBilling } = this.model();
      try {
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

    if (this.profileForm().invalid()) {
      this.focusAfterRender('[aria-describedby$="-error"]');
    }
  }

  protected onPageClick(event: MouseEvent): void {
    if (!this.loaded() || this.editing() || !(event.target instanceof Element)) {
      return;
    }
    const clicked = event.target.closest(
      'app-input-field, app-address-fields, [data-field], label',
    );
    if (!clicked) {
      return;
    }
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

  private watchScroll(): void {
    afterNextRender(() => {
      const sentinel = this.topSentinel()?.nativeElement;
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

  private focusAfterRender(selector: string): void {
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus(), {
      injector: this.injector,
    });
  }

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
      sameBilling: JSON.stringify(main) === JSON.stringify(billing),
    });
  }
}
