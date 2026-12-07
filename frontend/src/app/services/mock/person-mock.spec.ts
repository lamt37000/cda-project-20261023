import { TestBed } from '@angular/core/testing';
import { PersonMock } from './person-mock';

describe('PersonMock', () => {
  let service: PersonMock;

  beforeEach(() => {
    service = TestBed.inject(PersonMock);
  });

  it('gives the full name of a person', () => {
    expect(service.fullName(1)).toBe('Jean Dupont');
    expect(service.fullName(999)).toBe('');
  });

  it('filters persons by role', () => {
    const coaches = service.byRole('COACH');

    expect(coaches.length).toBeGreaterThan(0);
    expect(coaches.every((person) => person.role === 'COACH')).toBe(true);
  });

  it('adds a person', () => {
    const before = service.items().length;

    service.add({
      title: 'M',
      firstName: 'Luc',
      lastName: 'Test',
      email: 'luc.test@mail.fr',
      phone: '06 00 00 00 99',
      birthDate: '2000-01-01',
      address: '1 rue du Test, 69000 Lyon',
      role: 'MEMBER',
      status: 'ACTIVE',
    });

    expect(service.items().length).toBe(before + 1);
  });
});
