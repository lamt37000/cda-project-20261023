import { Component } from '@angular/core';
import { AccessRole } from '../../../models/menu.models';
import { LogoKinetik } from '../../../shared/logo-kinetik/logo-kinetik';
import { MenuList } from '../Menu/menu-list/menu-list';

@Component({
  imports: [LogoKinetik, MenuList],
  selector: 'app-sidebar',
  styleUrl: './sidebar.css',
  templateUrl: './sidebar.html',
})
export class Sidebar {
  /** Hard-coded until authentication provides the signed-in user's role. */
  protected readonly role: AccessRole = 'MANAGER';
}
