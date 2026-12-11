import { Component, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLogOut, lucidePanelLeftClose, lucidePanelLeftOpen } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { Auth } from '../../../services/auth/auth';
import { UserMock } from '../../../services/user-mock';
import { LogoKinetik } from '../../../shared/logo-kinetik/logo-kinetik';
import { MenuList } from '../Menu/menu-list/menu-list';
import { UserTag } from '../user-tag/user-tag';

/** localStorage key that remembers if the sidebar was collapsed. */
const COLLAPSED_KEY = 'kinetik.sidebar.collapsed';

@Component({
  imports: [LogoKinetik, MenuList, UserTag, HlmButton, NgIcon],
  providers: [provideIcons({ lucideLogOut, lucidePanelLeftClose, lucidePanelLeftOpen })],
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  /** Back-office only: shows the button that shrinks the sidebar to its icons. */
  readonly collapsible = input(false);
  /** True when only the icons are shown. Read from localStorage, so the choice is kept. */
  protected readonly collapsed = signal(localStorage.getItem(COLLAPSED_KEY) === 'true');
  protected readonly userService = inject(UserMock);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  /** Collapses or expands the sidebar and remembers the choice. */
  protected toggle(): void {
    this.collapsed.update((collapsed) => !collapsed);
    localStorage.setItem(COLLAPSED_KEY, String(this.collapsed()));
  }

  protected async signOut(): Promise<void> {
    this.auth.signOut();
    await this.router.navigateByUrl('/sign-in');
  }
}
