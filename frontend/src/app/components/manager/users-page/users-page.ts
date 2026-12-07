import { Component, computed, inject } from '@angular/core';
import { PersonStatus, PERSON_STATUS_LABELS } from '../../../models/person.models';
import { ROLE_LABELS } from '../../../models/user.models';
import { PersonMock } from '../../../services/mock/person-mock';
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

const STATUS_TONES: Record<PersonStatus, DataTableTone> = {
  ACTIVE: 'success',
  INACTIVE: 'danger',
};

const TONE_BY_LABEL = new Map<string, DataTableTone>(
  (Object.keys(PERSON_STATUS_LABELS) as PersonStatus[]).map((status) => [
    PERSON_STATUS_LABELS[status],
    STATUS_TONES[status],
  ]),
);

@Component({
  imports: [DataTable],
  selector: 'app-users-page',
  templateUrl: './users-page.html',
})
export class UsersPage {
  private readonly persons = inject(PersonMock).items;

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
      style: { tone: (label) => TONE_BY_LABEL.get(label) ?? 'success' },
    },
  ];

  protected readonly rows = computed<UserRow[]>(() =>
    this.persons().map((person) => ({
      name: `${person.lastName} ${person.firstName}`,
      email: person.email,
      role: ROLE_LABELS[person.role],
      status: PERSON_STATUS_LABELS[person.status],
    })),
  );
}
