import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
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
    expect(menuLabels()).not.toContain('Statistiques');

    userService.setUser({ firstName: 'Jean', lastName: 'Dupont', role: 'OWNER' });
    await fixture.whenStable();
    expect(menuLabels()).not.toContain('Abonnements');
    expect(menuLabels()).toContain('Statistiques');
  });

  it('shows the name and role label of the user from UserMock', async () => {
    userService.setUser({ firstName: 'Marie', lastName: 'Martin', role: 'MANAGER' });
    await fixture.whenStable();

    const userTag: HTMLElement = fixture.nativeElement.querySelector('app-user-tag');
    expect(userTag.textContent).toContain('Marie Martin');
    expect(userTag.textContent).toContain('Manager');
  });
});
