import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PersonMock } from '../../../services/mock/person-mock';
import { UsersPage } from './users-page';

describe('UsersPage', () => {
  let fixture: ComponentFixture<UsersPage>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [UsersPage] }).compileComponents();

    fixture = TestBed.createComponent(UsersPage);
    await fixture.whenStable();
  });

  it('lists the persons from the mock data', () => {
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    const total = TestBed.inject(PersonMock).items().length;

    expect(rows.length).toBe(Math.min(total, 10));
    expect(rows[0].textContent).toContain('Dupont Jean');
    expect(rows[0].textContent).toContain('jean.dupont@mail.fr');
  });

  it('shows the expected columns', () => {
    const headers = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('th')).map(
      (th) => th.textContent?.trim(),
    );

    expect(headers).toEqual(['Nom', 'Email', 'Rôle', 'Statut']);
  });
});
