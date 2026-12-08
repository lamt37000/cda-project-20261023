import { Component, computed, inject, resource, signal } from '@angular/core';
import { UserListItem } from '../../../models/user-list.models';
import { UserService } from '../../../services/data/user/user.service';
import { UserEditDialog } from '../user-edit-dialog/user-edit-dialog';
import {
  DataTable,
  DataTableColumn,
  DataTableTone,
} from '../../../shared/ui/data-table/data-table';

type UserRow = {
  id: number;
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
    id: user.id,
    name: `${user.lastName} ${user.firstName}`,
    email: user.email,
    role: user.role ?? '—',
    status: active ? ACTIVE : INACTIVE,
  };
}

@Component({
  imports: [DataTable, UserEditDialog],
  selector: 'app-users-page',
  templateUrl: './users-page.html',
})
export class UsersPage {
  private readonly userService = inject(UserService);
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

  protected readonly editing = signal<UserListItem | undefined>(undefined);

  protected readonly editLabel = (row: UserRow): string => `Modifier ${row.name}`;

  protected readonly rows = computed<UserRow[]>(() =>
    (this.users.hasValue() ? this.users.value() : []).map(toRow),
  );

  protected edit(row: UserRow): void {
    const user = this.users.hasValue()
      ? this.users.value().find((u) => u.id === row.id)
      : undefined;
    this.editing.set(user);
  }

  protected onSaved(): void {
    this.users.reload();
  }
}
