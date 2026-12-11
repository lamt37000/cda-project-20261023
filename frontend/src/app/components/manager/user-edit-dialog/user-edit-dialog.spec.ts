import type { Mock } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserDetails, UserListItem } from '../../../models/user-list.models';
import { UserService } from '../../../services/data/user/user.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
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

const EMPTY_ADDRESS = {
  line2: '',
  line3: '',
  line4: '',
  line5: '',
  postalCode: '',
  city: '',
  country: '',
};
const MAIN_ADDRESS = {
  ...EMPTY_ADDRESS,
  type: 'MAIN' as const,
  line4: '12 rue du Sport',
  postalCode: '69000',
  city: 'Lyon',
};

describe('UserEditDialog', () => {
  let update: Mock<UserService['update']>;
  let create: Mock<UserService['create']>;

  async function createDialog(
    user: UserListItem | null = USER,
  ): Promise<ComponentFixture<UserEditDialog>> {
    const service: UserService = {
      getAll: vi.fn(),
      search: vi.fn(),
      getRoles: vi.fn(),
      getTitles: vi.fn(async () => [
        { id: 1, label: 'M.' },
        { id: 2, label: 'Mme' },
      ]),
      getById: vi.fn(async (): Promise<UserDetails | undefined> =>
        user
          ? { ...user, titleId: 1, birthDate: '1990-05-14', addresses: [MAIN_ADDRESS] }
          : undefined,
      ),
      create,
      update,
      getSubscriptions: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [UserEditDialog],
      providers: [{ provide: UserService, useValue: service }],
    });
    const fixture = TestBed.createComponent(UserEditDialog);
    fixture.componentRef.setInput('user', user ?? undefined);
    fixture.componentRef.setInput('roles', ['Coach', 'Adhérent']);
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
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

  /** Messages shown in the toasts. */
  function toastMessages(): string[] {
    return TestBed.inject(ToastService)
      .toasts()
      .map((toast) => toast.message);
  }

  beforeEach(() => {
    create = vi.fn<UserService['create']>(async (data) => ({ ...data, id: 99 }));
    update = vi.fn<UserService['update']>(async (_id, changes) => ({
      ...USER,
      titleId: null,
      birthDate: null,
      addresses: [],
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
    expect(input(fixture, 'user-person-active').checked).toBe(true);
    expect(input(fixture, 'user-account-active').checked).toBe(true);
    expect((input(fixture, 'user-title') as unknown as HTMLSelectElement).value).toBe('1');
    expect(input(fixture, 'user-birth-date').value).toBe('1990-05-14');
    expect(input(fixture, 'main-address-line4').value).toBe('12 rue du Sport');
    expect(input(fixture, 'main-address-city').value).toBe('Lyon');
  });

  describe('addresses', () => {
    function tab(fixture: ComponentFixture<UserEditDialog>, id: string): HTMLButtonElement {
      return fixture.nativeElement.querySelector(`#${id}`) as HTMLButtonElement;
    }

    it('shows the main address first and the billing one in the second tab', async () => {
      const fixture = await createDialog();

      expect(tab(fixture, 'tab-main').getAttribute('aria-selected')).toBe('true');
      expect(input(fixture, 'billing-address-city')).toBeNull();

      tab(fixture, 'tab-billing').click();
      await fixture.whenStable();

      expect(tab(fixture, 'tab-billing').getAttribute('aria-selected')).toBe('true');
      expect(input(fixture, 'main-address-city')).toBeNull();
      expect(input(fixture, 'billing-address-city').value).toBe('');
    });

    it('sends the billing address typed in the second tab and keeps the main one', async () => {
      const fixture = await createDialog();

      tab(fixture, 'tab-billing').click();
      await fixture.whenStable();
      type(input(fixture, 'billing-address-line4'), '8 avenue de la Paix');
      type(input(fixture, 'billing-address-city'), 'Tours');
      await submit(fixture);

      expect(update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          addresses: [
            MAIN_ADDRESS,
            { ...EMPTY_ADDRESS, type: 'BILLING', line4: '8 avenue de la Paix', city: 'Tours' },
          ],
        }),
      );
    });

    it('copies the main address into the billing one when "identique" is checked', async () => {
      const fixture = await createDialog();

      tab(fixture, 'tab-billing').click();
      await fixture.whenStable();
      input(fixture, 'same-billing').click();
      await fixture.whenStable();

      expect(input(fixture, 'billing-address-city')).toBeNull();
      await submit(fixture);
      expect(update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({
          addresses: [MAIN_ADDRESS, { ...MAIN_ADDRESS, type: 'BILLING' }],
        }),
      );
    });

    it('lets the user clear the title and the birth date', async () => {
      const fixture = await createDialog();

      type(input(fixture, 'user-birth-date'), '');
      const select = fixture.nativeElement.querySelector('#user-title') as HTMLSelectElement;
      select.value = '';
      select.dispatchEvent(new Event('input'));
      select.dispatchEvent(new Event('change'));
      await submit(fixture);

      expect(update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ titleId: null, birthDate: null }),
      );
    });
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
      titleId: 1,
      birthDate: '1990-05-14',
      lastName: 'Dupont',
      firstName: 'Jeanne',
      email: 'jean.dupont@mail.fr',
      role: 'Adhérent',
      personActive: true,
      userActive: true,
      addresses: [MAIN_ADDRESS, { ...EMPTY_ADDRESS, type: 'BILLING' }],
    });
    expect(saved).toHaveBeenCalled();
    expect(closed).toHaveBeenCalled();
    expect(toastMessages()).toEqual(["L'utilisateur Jeanne Dupont a été modifié."]);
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
    expect(toastMessages()).toEqual([]);
    expect(closed).not.toHaveBeenCalled();
  });

  describe('without user (creation)', () => {
    it('opens empty with the creation title', async () => {
      const fixture = await createDialog(null);

      expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Nouvel utilisateur');
      expect(input(fixture, 'user-last-name').value).toBe('');
      const role = fixture.nativeElement.querySelector('#user-role') as HTMLSelectElement;
      expect(role.value).toBe('Adhérent');
      expect(Array.from(role.options).map((o) => o.value)).toEqual(['Coach', 'Adhérent']);
      expect(input(fixture, 'user-person-active').checked).toBe(true);
      expect(input(fixture, 'user-account-active').checked).toBe(true);
    });

    it('creates the user with the chosen role, emits saved and closes', async () => {
      const fixture = await createDialog(null);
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
        titleId: null,
        birthDate: null,
        addresses: [
          { ...EMPTY_ADDRESS, type: 'MAIN' },
          { ...EMPTY_ADDRESS, type: 'BILLING' },
        ],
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
      const fixture = await createDialog(null);

      await submit(fixture);

      expect(create).not.toHaveBeenCalled();
    });
  });

  describe('the two active flags', () => {
    function click(fixture: ComponentFixture<UserEditDialog>, id: string): void {
      input(fixture, id).click();
    }

    it('keeps an inactive person with an active account when only the name changes', async () => {
      const fixture = await createDialog({ ...USER, personActive: false, userActive: true });

      type(input(fixture, 'user-first-name'), 'Hugo');
      await submit(fixture);

      expect(update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ personActive: false, userActive: true }),
      );
    });

    it('keeps an active person with an inactive account when only the name changes', async () => {
      const fixture = await createDialog({ ...USER, personActive: true, userActive: false });

      type(input(fixture, 'user-first-name'), 'Manon');
      await submit(fixture);

      expect(update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ personActive: true, userActive: false }),
      );
    });

    it('changes only the flag that was toggled', async () => {
      const fixture = await createDialog();

      click(fixture, 'user-account-active');
      await submit(fixture);

      expect(update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ personActive: true, userActive: false }),
      );
    });

    it('hides the account flag for a person without account and sends no account state', async () => {
      const fixture = await createDialog({ ...USER, role: null, userActive: null });

      expect(fixture.nativeElement.querySelector('#user-account-active')).toBeNull();
      expect(fixture.nativeElement.querySelector('#user-role')).toBeNull();
      await submit(fixture);

      expect(update).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ userActive: null, role: null }),
      );
    });
  });
});
