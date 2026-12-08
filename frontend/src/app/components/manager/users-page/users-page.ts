import { Component, computed, inject, resource } from '@angular/core';
import { UserListItem } from '../../../models/user-list.models';
import { USER_SERVICE } from '../../../services/data/user/user.service';
import {
  DataTable,
  DataTableColumn,
  DataTableTone,
} from '../../../shared/ui/data-table/data-table';

type UserRow = {
  name: string;
  email: string;
  role: string;
  status: string;
};

const ACTIVE = 'Actif';
const INACTIVE = 'Inactif';

const STATUS_TONES = new Map<string, DataTableTone>([
  [ACTIVE, 'success'],
  [INACTIVE, 'danger'],
]);

function toRow(user: UserListItem): UserRow {
  const active = user.personActive && (user.userActive ?? true);
  return {
    name: `${user.lastName} ${user.firstName}`,
    email: user.email,
    role: user.role ?? '—',
    status: active ? ACTIVE : INACTIVE,
  };
}

@Component({
  imports: [DataTable],
  selector: 'app-users-page',
  templateUrl: './users-page.html',
})
export class UsersPage {
  private readonly userService = inject(USER_SERVICE);
  private readonly users = resource({ loader: () => this.userService.getAll() });

  protected readonly loadFailed = computed(() => this.users.error() !== undefined);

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
      style: { tone: (label) => STATUS_TONES.get(label) ?? 'success' },
    },
  ];

  protected readonly rows = computed<UserRow[]>(() =>
    (this.users.hasValue() ? this.users.value() : []).map(toRow),
  );
}
