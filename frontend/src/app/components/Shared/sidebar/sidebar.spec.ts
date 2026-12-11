import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Auth } from '../../../services/auth/auth';
import { UserMock } from '../../../services/user-mock';
import { Sidebar } from './sidebar';

describe('Sidebar', () => {
  let fixture: ComponentFixture<Sidebar>;
  let userService: UserMock;

  const menuLabels = () =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('li')).map((li) =>
      li.textContent?.trim(),
    );

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Sidebar],
      providers: [provideRouter([])],
    }).compileComponents();

    userService = TestBed.inject(UserMock);
    fixture = TestBed.createComponent(Sidebar);
  });

  it('filters the menu with the role of the user from UserMock', async () => {
    userService.setUser({ firstName: 'Jean', lastName: 'Dupont', role: 'MANAGER' });
    await fixture.whenStable();
    expect(menuLabels()).toContain('Abonnements');
    expect(menuLabels()).toContain('Statistiques');

    userService.setUser({ firstName: 'Jean', lastName: 'Dupont', role: 'OWNER' });
    await fixture.whenStable();
    expect(menuLabels()).toContain('Abonnements');
    expect(menuLabels()).toContain('Statistiques');

    userService.setUser({ firstName: 'Jean', lastName: 'Dupont', role: 'COACH' });
    await fixture.whenStable();
    expect(menuLabels()).not.toContain('Abonnements');
  });

  it('shows the name and role label of the user from UserMock', async () => {
    userService.setUser({ firstName: 'Marie', lastName: 'Martin', role: 'MANAGER' });
    await fixture.whenStable();

    const userTag: HTMLElement = fixture.nativeElement.querySelector('app-user-tag');
    expect(userTag.textContent).toContain('Marie Martin');
    expect(userTag.textContent).toContain('Manager');
  });

  it('signs out and goes back to the sign-in page', async () => {
    const auth = TestBed.inject(Auth);
    const signOut = vi.spyOn(auth, 'signOut');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    await fixture.whenStable();

    const button: HTMLButtonElement = fixture.nativeElement.querySelector(
      'button[aria-label="Se déconnecter"]',
    );
    expect(button.querySelector('ng-icon')?.getAttribute('name')).toBe('lucideLogOut');
    button.click();
    await fixture.whenStable();

    expect(signOut).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/sign-in');
  });
});
