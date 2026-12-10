import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  disabled,
  email,
  form,
  FormField,
  maxLength,
  required,
  submit,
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
import { AddressFields, AddressForm, emptyAddress } from '../address-fields/address-fields';

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Actif',
  PENDING: 'En attente',
  EXPIRED: 'Expiré',
  [CANCELLED_STATUS]: 'Résilié',
};

const toAddressForm = (details: UserDetails, type: string): AddressForm => {
  const { line2, line3, line4, line5, postalCode, city, country } =
    details.addresses.find((a) => a.type === type) ?? emptyAddress();
  return { line2, line3, line4, line5, postalCode, city, country };
};

const sameAddress = (a: AddressForm, b: AddressForm): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** Personal space: the person linked to the signed-in account, its addresses and subscriptions. */
@Component({
  imports: [DatePipe, FormField, FORM_CONTROLS, AddressFields, HlmButton],
  selector: 'app-profile-page',
  styleUrl: './profile-page.css',
  templateUrl: './profile-page.html',
})
export class ProfilePage {
  private readonly auth = inject(Auth);
  private readonly userService = inject(UserService);

  protected readonly editing = signal(false);
  protected readonly loaded = signal(false);
  protected readonly saveFailed = signal(false);
  protected readonly terminateFailed = signal(false);
  protected readonly titles = signal<UserTitle[]>([]);
  protected readonly subscriptions = signal<UserSubscription[]>([]);
  protected readonly addressTab = signal<'main' | 'billing'>('main');
  protected readonly endDate = signal(new Date().toISOString().slice(0, 10));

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
    disabled(path, () => !this.editing());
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

  protected canTerminate(subscription: UserSubscription): boolean {
    return subscription.status === 'ACTIVE' || subscription.status === 'PENDING';
  }

  protected edit(): void {
    this.saveFailed.set(false);
    this.editing.set(true);
  }

  protected cancel(): void {
    this.saveFailed.set(false);
    this.editing.set(false);
    this.fill();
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
      } catch {
        this.saveFailed.set(true);
      }
    });
  }

  protected async terminate(subscription: UserSubscription): Promise<void> {
    const personId = this.personId();
    const endDate = this.endDate();
    if (personId === undefined || !endDate || endDate < subscription.startDate) {
      this.terminateFailed.set(true);
      return;
    }
    this.terminateFailed.set(false);
    try {
      await this.userService.terminateSubscription(personId, subscription.id, endDate);
      this.subscriptions.set(await this.userService.getSubscriptions(personId));
    } catch {
      this.terminateFailed.set(true);
    }
  }

  private async load(): Promise<void> {
    const personId = this.personId();
    if (personId === undefined) {
      return;
    }
    const [titles, details, subscriptions] = await Promise.all([
      this.userService.getTitles(),
      this.userService.getById(personId),
      this.userService.getSubscriptions(personId),
    ]);
    this.titles.set(titles);
    this.subscriptions.set(subscriptions);
    this.details.set(details);
    this.fill();
    this.loaded.set(true);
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
