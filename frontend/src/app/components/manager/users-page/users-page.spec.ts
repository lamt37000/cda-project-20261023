import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PersonMock } from '../../../services/mock/person-mock';
import { ageFromBirthDate, UsersPage } from './users-page';

describe('ageFromBirthDate', () => {
  const now = new Date('2026-12-07');

  it('counts full years when the birthday has passed', () => {
    expect(ageFromBirthDate('1990-05-14', now)).toBe(36);
  });

  it('does not count the current year before the birthday', () => {
    expect(ageFromBirthDate('1990-12-25', now)).toBe(35);
  });
});

describe('UsersPage', () => {
  let fixture: ComponentFixture<UsersPage>;

  beforeEach(async () => {
    vi.stubGlobal(
      'ResizeObserver',
      vi.fn(function () {
        return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() };
      }),
    );
    await TestBed.configureTestingModule({
      imports: [UsersPage],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(UsersPage);
    await fixture.whenStable();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('lists the persons from the mock data', () => {
    const rows = fixture.nativeElement.querySelectorAll('tbody tr');
    const total = TestBed.inject(PersonMock).items().length;

    expect(rows.length).toBe(Math.min(total, 10));
    expect(rows[0].textContent).toContain('Dupont');
  });

  it('shows the expected columns', () => {
    const headers = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('th')).map(
      (th) => th.textContent?.trim(),
    );

    expect(headers).toEqual([
      'Nom',
      'Prénom',
      'E-mail',
      'Profil',
      'Statut',
      'Âge',
      'Retard de paiement',
    ]);
  });
});
