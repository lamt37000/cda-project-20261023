import { Service } from '@angular/core';
import { AccessRole } from '../../models/menu.models';
import { Person } from '../../models/person.models';
import { MockCrud } from './mock-crud';

const PERSONS: Person[] = [
  {
    id: 1,
    title: 'M',
    firstName: 'Jean',
    lastName: 'Dupont',
    email: 'jean.dupont@mail.fr',
    phone: '06 00 00 00 01',
    birthDate: '1990-05-14',
    address: '12 rue du Sport, 69000 Lyon',
    role: 'MEMBER',
    status: 'ACTIVE',
  },
  {
    id: 2,
    title: 'MME',
    firstName: 'Sophie',
    lastName: 'Martin',
    email: 'sophie.martin@mail.fr',
    phone: '06 00 00 00 02',
    birthDate: '1985-09-02',
    address: '4 avenue de la Gare, 69003 Lyon',
    role: 'COACH',
    status: 'ACTIVE',
  },
  {
    id: 3,
    title: 'M',
    firstName: 'Thomas',
    lastName: 'Petit',
    email: 'thomas.petit@mail.fr',
    phone: '06 00 00 00 03',
    birthDate: '1982-11-23',
    address: '8 rue Victor Hugo, 69002 Lyon',
    role: 'MANAGER',
    status: 'ACTIVE',
  },
  {
    id: 4,
    title: 'MME',
    firstName: 'Marie',
    lastName: 'Durand',
    email: 'marie.durand@mail.fr',
    phone: '06 00 00 00 04',
    birthDate: '1993-03-30',
    address: '27 cours Gambetta, 69007 Lyon',
    role: 'MEMBER',
    status: 'ACTIVE',
  },
  {
    id: 5,
    title: 'M',
    firstName: 'Paul',
    lastName: 'Leroy',
    email: 'paul.leroy@mail.fr',
    phone: '06 00 00 00 05',
    birthDate: '1988-07-19',
    address: '15 rue Garibaldi, 69006 Lyon',
    role: 'MEMBER',
    status: 'INACTIVE',
  },
  {
    id: 6,
    title: 'MME',
    firstName: 'Camille',
    lastName: 'Rousseau',
    email: 'camille.rousseau@mail.fr',
    phone: '06 00 00 00 06',
    birthDate: '1991-01-08',
    address: '3 place Bellecour, 69002 Lyon',
    role: 'COACH',
    status: 'ACTIVE',
  },
  {
    id: 7,
    title: 'M',
    firstName: 'Thomas',
    lastName: 'Bernard',
    email: 'thomas.bernard@mail.fr',
    phone: '06 00 00 00 07',
    birthDate: '1987-12-12',
    address: '19 rue de la Paix, 69001 Lyon',
    role: 'COACH',
    status: 'ACTIVE',
  },
  {
    id: 8,
    title: 'MME',
    firstName: 'Alice',
    lastName: 'Doe',
    email: 'alice.doe@mail.fr',
    phone: '06 00 00 00 08',
    birthDate: '1995-06-25',
    address: '6 rue des Fleurs, 69008 Lyon',
    role: 'MEMBER',
    status: 'ACTIVE',
  },
  {
    id: 9,
    title: 'M',
    firstName: 'Michel',
    lastName: 'Doe',
    email: 'michel.doe@mail.fr',
    phone: '06 00 00 00 09',
    birthDate: '1979-04-17',
    address: '21 rue Saint-Jean, 69005 Lyon',
    role: 'MEMBER',
    status: 'ACTIVE',
  },
  {
    id: 10,
    title: 'MME',
    firstName: 'Hélène',
    lastName: 'Garnier',
    email: 'helene.garnier@mail.fr',
    phone: '06 00 00 00 10',
    birthDate: '1975-10-05',
    address: '1 quai Claude Bernard, 69007 Lyon',
    role: 'OWNER',
    status: 'ACTIVE',
  },
];

@Service()
export class PersonMock extends MockCrud<Person> {
  constructor() {
    super(PERSONS);
  }

  fullName(id: number): string {
    const person = this.getById(id);
    return person ? `${person.firstName} ${person.lastName}` : '';
  }

  byRole(role: AccessRole): Person[] {
    return this.items().filter((person) => person.role === role);
  }
}
