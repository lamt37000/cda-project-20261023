import { Component, inject } from '@angular/core';
import { UserMock } from '../../../services/user-mock';
import { LogoKinetik } from '../../../shared/logo-kinetik/logo-kinetik';
import { MenuList } from '../Menu/menu-list/menu-list';
import { UserTag } from '../user-tag/user-tag';

@Component({
  imports: [LogoKinetik, MenuList, UserTag],
  selector: 'app-sidebar',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  protected readonly userService = inject(UserMock);
}
