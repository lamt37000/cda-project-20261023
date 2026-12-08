import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UserListItem } from '../../../models/user-list.models';
import { UserService } from '../../../services/data/user/user.service';
import { UsersPage } from './users-page';

const USERS: UserListItem[] = [
  {
    id: 1,
    lastName: 'Dupont',
    firstName: 'Jean',
    email: 'jean.dupont@mail.fr',
    role: 'Adhérent',
    personActive: true,
    userActive: true,
  },
  {
    id: 2,
    lastName: 'Leroy',
    firstName: 'Paul',
    email: 'paul.leroy@mail.fr',
    role: 'Adhérent',
    personActive: true,
    userActive: false,
  },
  {
    id: 3,
    lastName: 'Sans',
    firstName: 'Compte',
    email: 'sans.compte@mail.fr',
    role: null,
    personActive: true,
    userActive: null,
  },
];

async function createPage(service: UserService): Promise<ComponentFixture<UsersPage>> {
  TestBed.configureTestingModule({
    imports: [UsersPage],
    providers: [{ provide: UserService, useValue: service }],
  });
  const fixture = TestBed.createComponent(UsersPage);
  await fixture.whenStable();
  return fixture;
}

describe('UsersPage', () => {
  it('lists the users returned by the service', async () => {
    const fixture = await createPage({
      getAll: vi.fn(async () => USERS),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    });

    const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
    expect(rows.length).toBe(3);
    expect(rows[0].textContent).toContain('Dupont Jean');
    expect(rows[0].textContent).toContain('jean.dupont@mail.fr');
    expect(rows[0].textContent).toContain('Actif');
  });

  it('shows the expected columns', async () => {
    const fixture = await createPage({
      getAll: vi.fn(async () => USERS),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    });

    const headers = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('th')).map(
      (th) => th.textContent?.trim(),
    );
    expect(headers).toEqual(['Nom', 'Email', 'Rôle', 'Statut', 'Actions']);
  });

  it('shows Inactif when the account is inactive and a dash when there is no role', async () => {
    const fixture = await createPage({
      getAll: vi.fn(async () => USERS),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    });

    const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));
    expect(rows[1].textContent).toContain('Inactif');
    expect(rows[2].textContent).toContain('—');
    expect(rows[2].textContent).toContain('Actif');
  });

  it('shows an error message when loading fails', async () => {
    const fixture = await createPage({
      getAll: vi.fn(async () => {
        throw new Error('boom');
      }),
      getById: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    });

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Impossible de charger',
    );
  });

  it('opens the edit dialog from the pen button and reloads the list after saving', async () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    });
    const getAll = vi.fn(async () => USERS);
    const update = vi.fn(async (_id: number, changes: Partial<UserListItem>) => ({
      ...USERS[0],
      ...changes,
    }));
    const fixture = await createPage({
      getAll,
      getById: vi.fn(),
      create: vi.fn(),
      update,
    });
    const el: HTMLElement = fixture.nativeElement;

    el.querySelector<HTMLButtonElement>('button[aria-label="Modifier Dupont Jean"]')?.click();
    await fixture.whenStable();
    expect(el.querySelector<HTMLInputElement>('#user-last-name')?.value).toBe('Dupont');

    el.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(update).toHaveBeenCalledWith(1, expect.objectContaining({ lastName: 'Dupont' }));
    expect(getAll).toHaveBeenCalledTimes(2);
    expect(el.querySelector('app-user-edit-dialog')).toBeNull();
  });
});
