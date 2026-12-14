import {
  Component,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import { debounce, form, FormField } from '@angular/forms/signals';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideSearch } from '@ng-icons/lucide';
import { UserListItem } from '../../../models/user-list.models';
import { UserService } from '../../../services/data/user/user.service';
import { DataTable, DataTableColumn } from '../../../shared/ui/data-table/data-table';
import { SaveButton } from '../../../shared/ui/button/save-button/save-button';
import { UserEditDialog } from '../user-edit-dialog/user-edit-dialog';

type UserRow = {
  id: number;
  name: string;
  email: string;
  role: string;
  status: string;
};

function toRow(user: UserListItem): UserRow {
  const active = user.personActive && (user.userActive ?? true);
  return {
    id: user.id,
    name: `${user.lastName} ${user.firstName}`,
    email: user.email,
    role: user.role ?? '—',
    status: active ? 'Actif' : 'Inactif',
  };
}

@Component({
  imports: [DataTable, UserEditDialog, FormField, NgIcon, SaveButton],
  providers: [provideIcons({ lucideSearch })],
  selector: 'app-users-page',
  templateUrl: './users-page.html',
})
export class UsersPage {
  private readonly userService = inject(UserService);

  protected readonly pageSize = 10;
  /** Text to look for, read from the URL (`/users?query=Alice Doe`), e.g. from the Finances page. */
  readonly query = input<string>();

  protected readonly filterModel = linkedSignal(() => ({ query: this.query() ?? '', role: '' }));
  protected readonly filters = form(this.filterModel, (path) => {
    debounce(path.query, 300);
  });

  protected readonly page = signal(1);

  private readonly users = resource({
    params: () => ({ ...this.filterModel(), page: this.page() }),
    loader: ({ params }) =>
      this.userService.search({
        query: params.query,
        role: params.role,
        page: params.page,
        pageSize: this.pageSize,
      }),
  });

  private readonly rolesResource = resource({ loader: () => this.userService.getRoles() });

  protected readonly roles = computed(() =>
    this.rolesResource.hasValue() ? this.rolesResource.value() : [],
  );
  private readonly items = computed(() => (this.users.hasValue() ? this.users.value().items : []));
  protected readonly total = computed(() => (this.users.hasValue() ? this.users.value().total : 0));
  protected readonly rows = computed(() => this.items().map(toRow));
  protected readonly loadFailed = computed(() => this.users.error() !== undefined);
  protected readonly emptyMessage = computed(() =>
    this.users.isLoading() ? 'Chargement...' : 'Aucun utilisateur trouvé.',
  );

  protected readonly creating = signal(false);
  protected readonly editing = signal<UserListItem | undefined>(undefined);
  protected readonly editLabel = (row: UserRow) => `Modifier ${row.name}`;

  protected readonly columns: DataTableColumn<UserRow>[] = [
    { accessorKey: 'name', header: 'Nom', style: { width: '220px', cellClass: 'font-semibold' } },
    {
      accessorKey: 'email',
      header: 'Email',
      style: { width: '280px', cellClass: 'text-muted-foreground' },
    },
    { accessorKey: 'role', header: 'Rôle', style: { width: '150px' } },
    {
      accessorKey: 'status',
      header: 'Statut',
      style: { tone: (status) => (status === 'Actif' ? 'success' : 'danger') },
    },
  ];

  constructor() {
    effect(() => {
      this.filterModel();
      this.page.set(1);
    });
  }

  protected edit(row: UserRow): void {
    this.editing.set(this.items().find((user) => user.id === row.id));
  }

  protected closeDialog(): void {
    this.creating.set(false);
    this.editing.set(undefined);
  }

  protected onSaved(): void {
    this.users.reload();
  }
}
