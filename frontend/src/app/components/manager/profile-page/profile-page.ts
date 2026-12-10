import { DatePipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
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
  maxLength,
  readonly as readOnly,
  required,
  submit,
  ValidationError,
} from '@angular/forms/signals';
import { HlmButton } from '@spartan-ng/helm/button';
import {
  CANCELLED_STATUS,
  UserDetails,
  UserSubscription,
  UserTitle,
} from '../../../models/user-list.models';
import { Auth } from '../../../services/auth/auth';
import { UserService } from '../../../services/data/user/user.service';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';
import { ContainerHeader } from '../../Shared/container-header/container-header';
import { AddressFields, AddressForm, emptyAddress } from '../address-fields/address-fields';

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Actif',
  PENDING: 'En attente',
  EXPIRED: 'Expiré',
  [CANCELLED_STATUS]: 'Résilié',
};

const STATUS_CLASSES: Record<string, string> = {
  ACTIVE: 'bg-success-light text-success',
  PENDING: 'bg-warning-light text-warning',
};

const toAddressForm = (details: UserDetails, type: string): AddressForm => {
  const { line2, line3, line4, line5, postalCode, city, country } =
    details.addresses.find((a) => a.type === type) ?? emptyAddress();
  return { line2, line3, line4, line5, postalCode, city, country };
};

const sameAddress = (a: AddressForm, b: AddressForm): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const today = (): string => new Date().toISOString().slice(0, 10);

/** Personal space: the person linked to the signed-in account, its addresses and subscriptions. */
@Component({
  imports: [DatePipe, FormField, FORM_CONTROLS, AddressFields, HlmButton, ContainerHeader],
  selector: 'app-profile-page',
  styleUrl: './profile-page.css',
  templateUrl: './profile-page.html',
})
export class ProfilePage {
  private readonly auth = inject(Auth);
  private readonly userService = inject(UserService);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly confirmDialog = viewChild.required<ElementRef<HTMLDialogElement>>('confirm');
  private readonly status = viewChild.required<ElementRef<HTMLElement>>('status');

  protected readonly editing = signal(false);
  protected readonly loaded = signal(false);
  protected readonly loadFailed = signal(false);
  protected readonly saveFailed = signal(false);
  /** Success message announced in the status area. */
  protected readonly notice = signal<string | null>(null);
  protected readonly titles = signal<UserTitle[]>([]);
  protected readonly subscriptions = signal<UserSubscription[]>([]);

  /** Subscription the confirmation dialog is about. */
  protected readonly target = signal<UserSubscription | null>(null);
  protected readonly endDate = signal(today());
  protected readonly terminating = signal(false);
  protected readonly terminateError = signal<string | null>(null);
  protected readonly terminateErrors = computed<ValidationError[]>(() => {
    const message = this.terminateError();
    return message ? [{ kind: 'terminate', message }] : [];
  });

  private readonly details = signal<UserDetails | undefined>(undefined);
  /** PERSONS.id of the account: nothing else can be read or changed from this page. */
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
    // Read mode: the text fields stay focusable and readable; a select or a checkbox has no
    // read-only state, so they are disabled.
    readOnly(path, () => !this.editing());
    disabled(path.titleId, () => !this.editing());
    disabled(path.sameBilling, () => !this.editing());
    required(path.lastName, { message: 'Le nom est obligatoire.' });
    maxLength(path.lastName, 30, { message: 'Le nom ne peut pas dépasser 30 caractères.' });
    required(path.firstName, { message: 'Le prénom est obligatoire.' });
    maxLength(path.firstName, 30, { message: 'Le prénom ne peut pas dépasser 30 caractères.' });
    required(path.email, { message: "L'email est obligatoire." });
    email(path.email, { message: "L'email n'est pas valide." });
    maxLength(path.email, 128, { message: "L'email ne peut pas dépasser 128 caractères." });
    maxLength(path.phone, 16, { message: 'Le téléphone ne peut pas dépasser 16 caractères.' });
    for (const address of [path.main, path.billing]) {
      maxLength(address.postalCode, 15, { message: 'Le code postal est trop long (15 max).' });
      maxLength(address.city, 38, { message: 'La localité est trop longue (38 max).' });
      maxLength(address.country, 38, { message: 'Le pays est trop long (38 max).' });
    }
  });

  constructor() {
    void this.load();
  }

  protected statusLabel(status: string): string {
    return STATUS_LABELS[status] ?? status;
  }

  protected statusClass(status: string): string {
    return STATUS_CLASSES[status] ?? 'bg-muted text-muted-foreground';
  }

  protected canTerminate(subscription: UserSubscription): boolean {
    return subscription.status === 'ACTIVE' || subscription.status === 'PENDING';
  }

  protected async load(): Promise<void> {
    const personId = this.personId();
    this.loadFailed.set(false);
    if (personId === undefined) {
      this.loadFailed.set(true);
      return;
    }
    try {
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
      this.fill();
      this.loaded.set(true);
    } catch {
      this.loadFailed.set(true);
    }
  }

  protected edit(): void {
    this.saveFailed.set(false);
    this.notice.set(null);
    this.editing.set(true);
    this.focusLater('#profile-title');
  }

  protected cancel(): void {
    this.saveFailed.set(false);
    this.editing.set(false);
    this.fill();
    this.focusLater('app-container-header button');
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    const personId = this.personId();
    if (personId === undefined) {
      return;
    }
    this.saveFailed.set(false);
    await submit(this.profileForm, async () => {
      const { titleId, birthDate, lastName, firstName, email, phone, main, billing, sameBilling } =
        this.model();
      try {
        this.details.set(
          await this.userService.update(personId, {
            titleId: titleId ? Number(titleId) : null,
            birthDate: birthDate || null,
            lastName,
            firstName,
            email,
            phone: phone || null,
            addresses: [
              { type: 'MAIN' as const, ...main },
              { type: 'BILLING' as const, ...(sameBilling ? main : billing) },
            ],
          }),
        );
        this.editing.set(false);
        this.fill();
        this.notice.set('Informations enregistrées.');
        this.focusLater('app-container-header button');
      } catch {
        this.saveFailed.set(true);
      }
    });
    if (this.profileForm().invalid()) {
      this.focusLater('[aria-describedby$="-error"]');
    }
  }

  protected openTerminate(subscription: UserSubscription): void {
    this.target.set(subscription);
    this.endDate.set(today());
    this.terminateError.set(null);
    this.confirmDialog().nativeElement.showModal();
  }

  protected async confirmTerminate(): Promise<void> {
    const personId = this.personId();
    const subscription = this.target();
    const endDate = this.endDate();
    if (personId === undefined || !subscription) {
      return;
    }
    if (!endDate) {
      this.terminateError.set('Choisissez une date de fin.');
      return;
    }
    if (endDate < subscription.startDate) {
      this.terminateError.set("La date de fin doit être après le début de l'abonnement.");
      return;
    }
    this.terminateError.set(null);
    this.terminating.set(true);
    try {
      await this.userService.terminateSubscription(personId, subscription.id, endDate);
      this.subscriptions.set(await this.userService.getSubscriptions(personId));
      this.confirmDialog().nativeElement.close();
      this.notice.set('Abonnement résilié.');
      this.focusLater(this.status().nativeElement);
    } catch {
      this.terminateError.set('La résiliation a échoué. Réessayez.');
    } finally {
      this.terminating.set(false);
    }
  }

  /** Moves the focus once the view shows the element (the previous one may be gone). */
  private focusLater(target: string | HTMLElement): void {
    afterNextRender(
      () => {
        const element =
          typeof target === 'string'
            ? this.host.nativeElement.querySelector<HTMLElement>(target)
            : target;
        element?.focus();
      },
      { injector: this.injector },
    );
  }

  /** Puts the saved values back into the form. */
  private fill(): void {
    const details = this.details();
    if (!details) {
      return;
    }
    const main = toAddressForm(details, 'MAIN');
    const billing = toAddressForm(details, 'BILLING');
    this.model.set({
      titleId: details.titleId ? String(details.titleId) : '',
      birthDate: details.birthDate ?? '',
      lastName: details.lastName,
      firstName: details.firstName,
      email: details.email,
      phone: details.phone ?? '',
      main,
      billing,
      sameBilling: sameAddress(main, billing),
    });
  }
}
