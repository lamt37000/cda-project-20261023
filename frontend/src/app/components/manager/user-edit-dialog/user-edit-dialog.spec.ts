import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserListItem } from '../../../models/user-list.models';
import { UserService } from '../../../services/data/user/user.service';
import { UserEditDialog } from './user-edit-dialog';

const USER: UserListItem = {
  id: 1,
  lastName: 'Dupont',
  firstName: 'Jean',
  email: 'jean.dupont@mail.fr',
  role: 'Adhérent',
  personActive: true,
  userActive: true,
};

describe('UserEditDialog', () => {
  let update: Mock<UserService['update']>;
  let create: Mock<UserService['create']>;

  async function createDialog(withUser = true): Promise<ComponentFixture<UserEditDialog>> {
    const service: UserService = {
      getAll: vi.fn(),
      search: vi.fn(),
      getRoles: vi.fn(),
      getById: vi.fn(),
      create,
      update,
    };
    TestBed.configureTestingModule({
      imports: [UserEditDialog],
      providers: [{ provide: UserService, useValue: service }],
    });
    const fixture = TestBed.createComponent(UserEditDialog);
    fixture.componentRef.setInput('user', withUser ? USER : undefined);
    fixture.componentRef.setInput('roles', ['Coach', 'Adhérent']);
    await fixture.whenStable();
    return fixture;
  }

  function input(fixture: ComponentFixture<UserEditDialog>, id: string): HTMLInputElement {
    return fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement;
  }

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  async function submit(fixture: ComponentFixture<UserEditDialog>): Promise<void> {
    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  }

  beforeEach(() => {
    create = vi.fn<UserService['create']>(async (data) => ({ ...data, id: 99 }));
    update = vi.fn<UserService['update']>(async (_id, changes) => ({
      ...USER,
      ...changes,
    }));
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    });
  });

  it('opens as a modal pre-filled with the user', async () => {
    const fixture = await createDialog();

    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(input(fixture, 'user-last-name').value).toBe('Dupont');
    expect(input(fixture, 'user-first-name').value).toBe('Jean');
    expect(input(fixture, 'user-email').value).toBe('jean.dupont@mail.fr');
    expect(input(fixture, 'user-active').checked).toBe(true);
  });

  it('saves the changes, emits saved and closes', async () => {
    const fixture = await createDialog();
    const saved = vi.fn();
    const closed = vi.fn();
    fixture.componentInstance.saved.subscribe(saved);
    fixture.componentInstance.closed.subscribe(closed);

    type(input(fixture, 'user-first-name'), 'Jeanne');
    await submit(fixture);

    expect(update).toHaveBeenCalledWith(1, {
      lastName: 'Dupont',
      firstName: 'Jeanne',
      email: 'jean.dupont@mail.fr',
      role: 'Adhérent',
      personActive: true,
      userActive: true,
    });
    expect(saved).toHaveBeenCalled();
    expect(closed).toHaveBeenCalled();
  });

  it('does not save an invalid form and shows the error', async () => {
    const fixture = await createDialog();

    type(input(fixture, 'user-email'), 'pas-un-email');
    await submit(fixture);

    expect(update).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('email');
  });

  it('shows an error and stays open when saving fails', async () => {
    update.mockRejectedValue(new Error('boom'));
    const fixture = await createDialog();
    const closed = vi.fn();
    fixture.componentInstance.closed.subscribe(closed);

    await submit(fixture);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('échoué');
    expect(closed).not.toHaveBeenCalled();
  });

  describe('without user (creation)', () => {
    it('opens empty with the creation title', async () => {
      const fixture = await createDialog(false);

      expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Nouvel utilisateur');
      expect(input(fixture, 'user-last-name').value).toBe('');
      expect(input(fixture, 'user-active').checked).toBe(true);
    });

    it('creates the user with the chosen role, emits saved and closes', async () => {
      const fixture = await createDialog(false);
      const saved = vi.fn();
      fixture.componentInstance.saved.subscribe(saved);

      type(input(fixture, 'user-last-name'), 'Nouveau');
      type(input(fixture, 'user-first-name'), 'Membre');
      type(input(fixture, 'user-email'), 'nouveau.membre@mail.fr');
      const select = fixture.nativeElement.querySelector('#user-role') as HTMLSelectElement;
      select.value = 'Coach';
      select.dispatchEvent(new Event('input'));
      select.dispatchEvent(new Event('change'));
      await submit(fixture);

      const data = {
        lastName: 'Nouveau',
        firstName: 'Membre',
        email: 'nouveau.membre@mail.fr',
        role: 'Coach',
        personActive: true,
        userActive: true,
      };
      expect(create).toHaveBeenCalledWith(data);
      expect(update).not.toHaveBeenCalled();
      expect(saved).toHaveBeenCalled();
    });

    it('does not create an empty form', async () => {
      const fixture = await createDialog(false);

      await submit(fixture);

      expect(create).not.toHaveBeenCalled();
    });
  });
});
