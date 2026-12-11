import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { email, form, FormField, required, submit } from '@angular/forms/signals';
import { UserListItem, UserTitle } from '../../../models/user-list.models';
import { UserService } from '../../../services/data/user/user.service';
import { AddressFields, AddressForm, emptyAddress } from '../address-fields/address-fields';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';
import { ToastService } from '../../../shared/ui/toast/toast.service';

const DEFAULT_ROLE = 'Adhérent';

@Component({
  selector: 'app-user-edit-dialog',
  imports: [FormField, FORM_CONTROLS, AddressFields, HlmButton],
  templateUrl: './user-edit-dialog.html',
})
export class UserEditDialog {
  readonly user = input<UserListItem>();
  readonly roles = input<string[]>([]);
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly userService = inject(UserService);
  private readonly toast = inject(ToastService);

  /** Shown in the dialog: a toast would be inert behind the modal dialog. */
  protected readonly saveFailed = signal(false);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly hasAccount = computed(() => this.user()?.userActive !== null);
  protected readonly titles = signal<UserTitle[]>([]);
  protected readonly addressTab = signal<'main' | 'billing'>('main');
  protected readonly model = signal({
    titleId: '',
    birthDate: '',
    lastName: '',
    firstName: '',
    email: '',
    role: DEFAULT_ROLE,
    personActive: true,
    userActive: true,
    main: emptyAddress(),
    billing: emptyAddress(),
    sameBilling: false,
  });
  protected readonly userForm = form(this.model, (path) => {
    required(path.lastName, { message: 'Le nom est obligatoire.' });
    required(path.firstName, { message: 'Le prénom est obligatoire.' });
    required(path.email, { message: "L'email est obligatoire." });
    email(path.email, { message: "L'email n'est pas valide." });
  });

  constructor() {
    afterNextRender(async () => {
      this.dialog().nativeElement.showModal();
      this.titles.set(await this.userService.getTitles());
      const user = this.user();
      const details = user && (await this.userService.getById(user.id));
      if (details) {
        const address = (type: string): AddressForm => {
          const { line2, line3, line4, line5, postalCode, city } =
            details.addresses.find((a) => a.type === type) ?? emptyAddress();
          return { line2, line3, line4, line5, postalCode, city };
        };
        this.model.set({
          titleId: details.titleId ? String(details.titleId) : '',
          birthDate: details.birthDate ?? '',
          lastName: details.lastName,
          firstName: details.firstName,
          email: details.email,
          role: details.role ?? DEFAULT_ROLE,
          personActive: details.personActive,
          userActive: details.userActive ?? true,
          main: address('MAIN'),
          billing: address('BILLING'),
          sameBilling: JSON.stringify(address('MAIN')) === JSON.stringify(address('BILLING')),
        });
      }
    });
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.saveFailed.set(false);
    await submit(this.userForm, async () => {
      const {
        titleId,
        birthDate,
        lastName,
        firstName,
        email,
        role,
        personActive,
        userActive,
        main,
        billing,
        sameBilling,
      } = this.model();
      const data = {
        titleId: titleId ? Number(titleId) : null,
        birthDate: birthDate || null,
        addresses: [
          { type: 'MAIN' as const, ...main },
          { type: 'BILLING' as const, ...(sameBilling ? main : billing) },
        ],
        lastName,
        firstName,
        email,
        role: this.hasAccount() ? role : null,
        personActive,
        userActive: this.hasAccount() ? userActive : null,
      };
      const user = this.user();
      try {
        if (user) {
          await this.userService.update(user.id, data);
          this.toast.success(`L'utilisateur ${firstName} ${lastName} a été modifié.`);
        } else {
          await this.userService.create(data);
          this.toast.success(`L'utilisateur ${firstName} ${lastName} a été créé.`);
        }
        this.saved.emit();
        this.close();
      } catch {
        this.saveFailed.set(true);
      }
    });
  }
}
