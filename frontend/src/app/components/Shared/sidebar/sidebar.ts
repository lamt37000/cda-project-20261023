import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideLogOut } from '@ng-icons/lucide';
import { HlmButton } from '@spartan-ng/helm/button';
import { Auth } from '../../../services/auth/auth';
import { UserMock } from '../../../services/user-mock';
import { LogoKinetik } from '../../../shared/logo-kinetik/logo-kinetik';
import { MenuList } from '../Menu/menu-list/menu-list';
import { UserTag } from '../user-tag/user-tag';

@Component({
  imports: [LogoKinetik, MenuList, UserTag, HlmButton, NgIcon],
  providers: [provideIcons({ lucideLogOut })],
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  protected readonly userService = inject(UserMock);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);

  protected async signOut(): Promise<void> {
    this.auth.signOut();
    await this.router.navigateByUrl('/sign-in');
  }
}
