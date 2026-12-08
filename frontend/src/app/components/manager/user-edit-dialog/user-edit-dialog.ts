import {
  afterNextRender,
  Component,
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
  readonly user = input.required<UserListItem>();
  readonly saved = output<UserListItem>();
  readonly closed = output<void>();

  private readonly userService = inject(UserService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  protected readonly saveError = signal(false);

  protected readonly model = signal({ lastName: '', firstName: '', email: '', active: true });
  protected readonly userForm = form(this.model, (path) => {
    required(path.lastName, { message: 'Le nom est obligatoire.' });
    required(path.firstName, { message: 'Le prénom est obligatoire.' });
    required(path.email, { message: "L'email est obligatoire." });
    email(path.email, { message: "L'email n'est pas valide." });
  });

  constructor() {
    afterNextRender(() => {
      const user = this.user();
      this.model.set({
        lastName: user.lastName,
        firstName: user.firstName,
        email: user.email,
        active: user.personActive && (user.userActive ?? true),
      });
      this.dialog().nativeElement.showModal();
    });
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected async save(event: Event): Promise<void> {
    event.preventDefault();
    this.saveError.set(false);
    await submit(this.userForm, async () => {
      const { lastName, firstName, email, active } = this.model();
      const user = this.user();
      try {
        const updated = await this.userService.update(user.id, {
          lastName: lastName.trim(),
          firstName: firstName.trim(),
          email: email.trim(),
          personActive: active,
          ...(user.userActive === null ? {} : { userActive: active }),
        });
        this.saved.emit(updated);
        this.close();
      } catch {
        this.saveError.set(true);
      }
    });
  }
}
