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
import { email, form, FormField, required, submit } from '@angular/forms/signals';
import { UserListItem } from '../../../models/user-list.models';
import { UserService } from '../../../services/data/user/user.service';
import { FORM_CONTROLS } from '../../../shared/ui/form-controls';

@Component({
  selector: 'app-user-edit-dialog',
  imports: [FormField, FORM_CONTROLS],
  templateUrl: './user-edit-dialog.html',
})
export class UserEditDialog {
  readonly user = input<UserListItem>();
  readonly roles = input<string[]>([]);
  readonly saved = output<void>();
  readonly closed = output<void>();

  private readonly userService = inject(UserService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly hasAccount = computed(() => this.user()?.userActive !== null);
  protected readonly saveFailed = signal(false);
  protected readonly model = signal({
    lastName: '',
    firstName: '',
    email: '',
    role: '',
    personActive: true,
    userActive: true,
  });
  protected readonly userForm = form(this.model, (path) => {
    required(path.lastName, { message: 'Le nom est obligatoire.' });
    required(path.firstName, { message: 'Le prénom est obligatoire.' });
    required(path.email, { message: "L'email est obligatoire." });
    email(path.email, { message: "L'email n'est pas valide." });
  });

  constructor() {
    afterNextRender(() => {
      const user = this.user();
      if (user) {
        this.model.set({
          lastName: user.lastName,
          firstName: user.firstName,
          email: user.email,
          role: user.role ?? '',
          personActive: user.personActive,
          userActive: user.userActive ?? true,
        });
      }
      this.dialog().nativeElement.showModal();
    });
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.saveFailed.set(false);
    await submit(this.userForm, async () => {
      const { lastName, firstName, email, role, personActive, userActive } = this.model();
      const data = {
        lastName,
        firstName,
        email,
        role: role || null,
        personActive,
        userActive: this.hasAccount() ? userActive : null,
      };
      const user = this.user();
      try {
        if (user) {
          await this.userService.update(user.id, data);
        } else {
          await this.userService.create(data);
        }
        this.saved.emit();
        this.close();
      } catch {
        this.saveFailed.set(true);
      }
    });
  }
}
