import { TestBed } from '@angular/core/testing';
import { UserMock } from './user-mock';

describe('UserMock', () => {
  let service: UserMock;

  beforeEach(() => {
    service = TestBed.inject(UserMock);
  });

  it('provides a default user with its role label', () => {
    expect(service.user()).toEqual({
      firstName: 'Ludovic',
      lastName: 'FORESTIER',
      role: 'MANAGER',
    });
    expect(service.roleLabel()).toBe('Manager');
  });

  it('updates the user and its role label', () => {
    service.setUser({ firstName: 'Marie', lastName: 'Martin', role: 'COACH' });

    expect(service.user().firstName).toBe('Marie');
    expect(service.roleLabel()).toBe('Coach');
  });
});
