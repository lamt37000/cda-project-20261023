import { Component, computed, inject } from '@angular/core';
import { PERSON_STATUS_LABELS } from '../../../models/person.models';
import { ROLE_LABELS } from '../../../models/user.models';
import { PaymentMock } from '../../../services/mock/payment-mock';
import { PersonMock } from '../../../services/mock/person-mock';
import { DataTable, DataTableColumn } from '../../../shared/ui/data-table/data-table';

type UserRow = {
  lastName: string;
  firstName: string;
  email: string;
  role: string;
  status: string;
  age: number;
  late: string;
};

/** Full years elapsed between an ISO birth date and `now`. */
export function ageFromBirthDate(birthDate: string, now: Date): number {
  const birth = new Date(birthDate);
  const hadBirthday =
    now.getMonth() > birth.getMonth() ||
    (now.getMonth() === birth.getMonth() && now.getDate() >= birth.getDate());
  return now.getFullYear() - birth.getFullYear() - (hadBirthday ? 0 : 1);
}

@Component({
  imports: [DataTable],
  selector: 'app-users-page',
  templateUrl: './users-page.html',
})
export class UsersPage {
  private readonly persons = inject(PersonMock).items;
  private readonly payments = inject(PaymentMock).items;

  protected readonly columns: DataTableColumn<UserRow>[] = [
    { accessorKey: 'lastName', header: 'Nom' },
    { accessorKey: 'firstName', header: 'Prénom' },
    { accessorKey: 'email', header: 'E-mail' },
    { accessorKey: 'role', header: 'Profil' },
    { accessorKey: 'status', header: 'Statut' },
    { accessorKey: 'age', header: 'Âge' },
    { accessorKey: 'late', header: 'Retard de paiement' },
  ];

  protected readonly rows = computed<UserRow[]>(() => {
    const now = new Date();
    // Mock: a payment is considered late when it has failed.
    const latePersonIds = new Set(
      this.payments()
        .filter((payment) => payment.status === 'FAILED')
        .map((payment) => payment.personId),
    );

    return this.persons().map((person) => ({
      lastName: person.lastName,
      firstName: person.firstName,
      email: person.email,
      role: ROLE_LABELS[person.role],
      status: PERSON_STATUS_LABELS[person.status],
      age: ageFromBirthDate(person.birthDate, now),
      late: latePersonIds.has(person.id) ? 'Oui' : 'Non',
    }));
  });
}
