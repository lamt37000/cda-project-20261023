import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIcons } from '@ng-icons/core';
import { lucideUsers } from '@ng-icons/lucide';
import { MenuItem } from './menu-item';

@Component({ template: '' })
class Dummy {}

describe('MenuItem', () => {
  let fixture: ComponentFixture<MenuItem>;
  let link: HTMLAnchorElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MenuItem],
      providers: [
        provideRouter([
          { path: 'users', component: Dummy },
          { path: 'other', component: Dummy },
        ]),
        provideIcons({ lucideUsers }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MenuItem);
    fixture.componentRef.setInput('label', 'Utilisateurs');
    fixture.componentRef.setInput('icon', 'lucideUsers');
    fixture.componentRef.setInput('link', '/users');
    await fixture.whenStable();
    link = fixture.nativeElement.querySelector('a');
  });

  it('renders a link with its label', () => {
    expect(link.getAttribute('href')).toBe('/users');
    expect(link.textContent?.trim()).toBe('Utilisateurs');
  });

  it('is active when the current route matches', async () => {
    await TestBed.inject(Router).navigateByUrl('/users');
    await fixture.whenStable();

    expect(link.classList).toContain('active');
    expect(link.getAttribute('aria-current')).toBe('page');
  });

  it('is not active on another route', async () => {
    await TestBed.inject(Router).navigateByUrl('/other');
    await fixture.whenStable();

    expect(link.classList).not.toContain('active');
    expect(link.hasAttribute('aria-current')).toBe(false);
  });

  it('shows only the icon when collapsed, with the label as a tooltip', async () => {
    fixture.componentRef.setInput('collapsed', true);
    await fixture.whenStable();
    expect(link.getAttribute('title')).toBe('Utilisateurs');
    expect(link.querySelector('span')?.classList).toContain('sr-only');
    expect(link.textContent?.trim()).toBe('Utilisateurs');
  });
});
