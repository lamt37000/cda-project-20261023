import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Page } from '../../../models/page.models';
import { UserListItem, UserSearch } from '../../../models/user-list.models';
import { UserService } from '../../../services/data/user/user.service';
import { UsersPage } from './users-page';

function user(id: number, overrides: Partial<UserListItem> = {}): UserListItem {
  return {
    id,
    lastName: `Nom${String(id).padStart(2, '0')}`,
    firstName: 'Prénom',
    email: `user${id}@mail.fr`,
    role: 'Adhérent',
    personActive: true,
    userActive: true,
    ...overrides,
  };
}

const USERS: UserListItem[] = [
  user(1, { lastName: 'Dupont', firstName: 'Jean', email: 'jean.dupont@mail.fr' }),
  user(2, { lastName: 'Leroy', firstName: 'Paul', userActive: false }),
  user(3, { lastName: 'Sans', firstName: 'Compte', role: null, userActive: null }),
  user(4, { lastName: 'Martin', firstName: 'Sophie', role: 'Coach' }),
];

type FakeService = UserService & {
  create: ReturnType<typeof vi.fn<UserService['create']>>;
  search: ReturnType<typeof vi.fn<UserService['search']>>;
  update: ReturnType<typeof vi.fn<UserService['update']>>;
};

/** In-memory service: filters and pages like the real ones. */
function fakeService(users: UserListItem[]): FakeService {
  return {
    getAll: vi.fn(async () => users),
    getById: vi.fn(async (id: number) => ({
      ...(users.find((u) => u.id === id) as UserListItem),
      titleId: null,
      birthDate: null,
      addresses: [],
    })),
    getTitles: vi.fn(async () => []),
    create: vi.fn<UserService['create']>(),
    update: vi.fn<UserService['update']>(),
    getRoles: vi.fn(async () => ['Patron', 'Coach', 'Adhérent']),
    getSubscriptions: vi.fn(),
    search: vi.fn<UserService['search']>(
      async ({ query, role, page, pageSize }: UserSearch): Promise<Page<UserListItem>> => {
        const text = (query ?? '').toLowerCase();
        const matching = users.filter(
          (u) =>
            (!text || `${u.lastName} ${u.firstName} ${u.email}`.toLowerCase().includes(text)) &&
            (!role || u.role === role),
        );
        return {
          items: matching.slice((page - 1) * pageSize, page * pageSize),
          total: matching.length,
        };
      },
    ),
  };
}

async function createPage(service: UserService): Promise<ComponentFixture<UsersPage>> {
  TestBed.configureTestingModule({
    imports: [UsersPage],
    providers: [{ provide: UserService, useValue: service }],
  });
  const fixture = TestBed.createComponent(UsersPage);
  await fixture.whenStable();
  return fixture;
}

const bodyRows = (fixture: ComponentFixture<UsersPage>): HTMLElement[] =>
  Array.from(fixture.nativeElement.querySelectorAll('tbody tr'));

describe('UsersPage', () => {
  it('lists the users returned by the service', async () => {
    const fixture = await createPage(fakeService(USERS));

    const rows = bodyRows(fixture);
    expect(rows.length).toBe(4);
    expect(rows[0].textContent).toContain('Dupont Jean');
    expect(rows[0].textContent).toContain('jean.dupont@mail.fr');
    expect(rows[0].textContent).toContain('Actif');
  });

  it('shows the expected columns', async () => {
    const fixture = await createPage(fakeService(USERS));

    const headers = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('th')).map(
      (th) => th.textContent?.trim(),
    );
    expect(headers).toEqual(['Nom', 'Email', 'Rôle', 'Statut', 'Actions']);
  });

  it('shows Inactif for an inactive account and a dash for a missing role', async () => {
    const fixture = await createPage(fakeService(USERS));

    const rows = bodyRows(fixture);
    expect(rows[1].textContent).toContain('Inactif');
    expect(rows[2].textContent).toContain('—');
  });

  it('shows an error message when loading fails', async () => {
    const service = fakeService(USERS);
    service.search.mockRejectedValue(new Error('boom'));

    const fixture = await createPage(service);

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Impossible de charger',
    );
  });

  it('asks the service for the first page of 10', async () => {
    const service = fakeService(USERS);

    await createPage(service);

    expect(service.search).toHaveBeenCalledWith({
      query: '',
      role: '',
      page: 1,
      pageSize: 10,
    });
  });

  it('searches the text given in the URL (?query=)', async () => {
    const service = fakeService(USERS);
    TestBed.configureTestingModule({
      imports: [UsersPage],
      providers: [{ provide: UserService, useValue: service }],
    });
    const fixture = TestBed.createComponent(UsersPage);
    fixture.componentRef.setInput('query', 'Dupont');
    await fixture.whenStable();

    expect(service.search).toHaveBeenLastCalledWith({
      query: 'Dupont',
      role: '',
      page: 1,
      pageSize: 10,
    });
    expect((fixture.nativeElement.querySelector('#users-search') as HTMLInputElement).value).toBe(
      'Dupont',
    );
  });

  it('offers the roles of the service in the role filter', async () => {
    const fixture = await createPage(fakeService(USERS));

    const options = Array.from<HTMLOptionElement>(
      fixture.nativeElement.querySelectorAll('#users-role option'),
    ).map((option) => option.textContent?.trim());
    expect(options).toEqual(['Tous les rôles', 'Patron', 'Coach', 'Adhérent']);
  });

  it('filters by role through the service', async () => {
    const service = fakeService(USERS);
    const fixture = await createPage(service);
    const select: HTMLSelectElement = fixture.nativeElement.querySelector('#users-role');

    select.value = 'Coach';
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.search).toHaveBeenLastCalledWith(expect.objectContaining({ role: 'Coach' }));
    const rows = bodyRows(fixture);
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('Martin Sophie');
  });

  it('searches through the service once the user stops typing', async () => {
    const service = fakeService(USERS);
    const fixture = await createPage(service);
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#users-search');

    input.value = 'leroy';
    input.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 400));
    await fixture.whenStable();

    expect(service.search).toHaveBeenLastCalledWith(expect.objectContaining({ query: 'leroy' }));
    const rows = bodyRows(fixture);
    expect(rows.length).toBe(1);
    expect(rows[0].textContent).toContain('Leroy Paul');
  });

  it('shows a specific message when nothing matches', async () => {
    const fixture = await createPage(fakeService(USERS));
    const input: HTMLInputElement = fixture.nativeElement.querySelector('#users-search');

    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 400));
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('tbody')?.textContent).toContain(
      'Aucun utilisateur trouvé',
    );
  });

  it('asks the service for the next page, and back to page 1 when a filter changes', async () => {
    const many = Array.from({ length: 25 }, (_, i) =>
      user(i + 1, { role: i < 12 ? 'Coach' : 'Adhérent' }),
    );
    const service = fakeService(many);
    const fixture = await createPage(service);
    const el: HTMLElement = fixture.nativeElement;
    expect(bodyRows(fixture).length).toBe(10);

    el.querySelector<HTMLButtonElement>('button[aria-label="Page 2"]')?.click();
    await fixture.whenStable();
    expect(service.search).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 }));
    expect(bodyRows(fixture)[0].textContent).toContain('Nom11');

    el.querySelector<HTMLButtonElement>('button[aria-label="Page 3"]')?.click();
    await fixture.whenStable();
    expect(bodyRows(fixture).length).toBe(5);

    const select = el.querySelector<HTMLSelectElement>('#users-role') as HTMLSelectElement;
    select.value = 'Coach';
    select.dispatchEvent(new Event('input'));
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();

    expect(service.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ role: 'Coach', page: 1 }),
    );
    expect(bodyRows(fixture).length).toBe(10);
  });

  it('opens the edit dialog from the pen button and reloads the list after saving', async () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    });
    const service = fakeService(USERS);
    const fixture = await createPage(service);
    const el: HTMLElement = fixture.nativeElement;
    const callsBefore = service.search.mock.calls.length;

    el.querySelector<HTMLButtonElement>('button[aria-label="Modifier Dupont Jean"]')?.click();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    expect(el.querySelector<HTMLInputElement>('#user-last-name')?.value).toBe('Dupont');

    el.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(service.update).toHaveBeenCalledWith(1, expect.objectContaining({ lastName: 'Dupont' }));
    expect(service.search.mock.calls.length).toBe(callsBefore + 1);
    expect(el.querySelector('app-user-edit-dialog')).toBeNull();
  });

  it('opens the empty dialog from the new user button and reloads the list after creating', async () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    });
    const service = fakeService(USERS);
    service.create.mockImplementation(async (data) => ({ ...data, id: 99 }));
    const fixture = await createPage(service);
    const el: HTMLElement = fixture.nativeElement;
    const callsBefore = service.search.mock.calls.length;

    el.querySelector<HTMLButtonElement>('app-save-button button')?.click();
    await fixture.whenStable();
    expect(el.querySelector('dialog h2')?.textContent).toContain('Nouvel utilisateur');

    const type = (id: string, value: string): void => {
      const input = el.querySelector<HTMLInputElement>(`#${id}`) as HTMLInputElement;
      input.value = value;
      input.dispatchEvent(new Event('input'));
    };
    type('user-last-name', 'Nouveau');
    type('user-first-name', 'Membre');
    type('user-email', 'nouveau@mail.fr');
    el.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(service.create).toHaveBeenCalledWith(expect.objectContaining({ lastName: 'Nouveau' }));
    expect(service.search.mock.calls.length).toBe(callsBefore + 1);
    expect(el.querySelector('app-user-edit-dialog')).toBeNull();
  });
});
