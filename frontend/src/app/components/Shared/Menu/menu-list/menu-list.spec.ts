import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AccessRole, MENU_ENTRIES } from '../../../../models/menu.models';
import { MenuList } from './menu-list';

describe('MenuList', () => {
  let fixture: ComponentFixture<MenuList>;

  const renderedLabels = () =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('li')).map((li) =>
      li.textContent?.trim(),
    );

  const allowedLabels = (role: AccessRole) =>
    MENU_ENTRIES.filter((entry) => entry.accessRoles.includes(role)).map((entry) => entry.label);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MenuList],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(MenuList);
  });

  it.each<AccessRole>(['MANAGER', 'COACH', 'OWNER'])(
    'shows a %s only the entries it may access',
    async (role) => {
      fixture.componentRef.setInput('role', role);
      await fixture.whenStable();

      expect(renderedLabels()).toEqual(allowedLabels(role));
    },
  );

  it('hides an entry from a role that is not allowed', async () => {
    fixture.componentRef.setInput('role', 'COACH');
    await fixture.whenStable();

    expect(renderedLabels()).not.toContain('Utilisateurs');
  });
});
