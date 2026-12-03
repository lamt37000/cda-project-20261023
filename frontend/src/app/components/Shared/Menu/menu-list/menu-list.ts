import { Component, input } from '@angular/core';
import { provideIcons } from '@ng-icons/core';
import {
  lucideCalendar,
  lucideChartColumn,
  lucideCreditCard,
  lucideDoorOpen,
  lucideDumbbell,
  lucideLayoutDashboard,
  lucideMessageSquare,
  lucideUser,
  lucideUsers,
  lucideWallet,
} from '@ng-icons/lucide';
import { MenuItem } from '../menu-item/menu-item';
import { AccessRole, MENU_ENTRIES } from '../../../../models/menu.models';

@Component({
  imports: [MenuItem],
  providers: [
    provideIcons({
      lucideLayoutDashboard,
      lucideUsers,
      lucideCreditCard,
      lucideWallet,
      lucideDumbbell,
      lucideDoorOpen,
      lucideMessageSquare,
      lucideCalendar,
      lucideChartColumn,
      lucideUser,
    }),
  ],
  selector: 'app-menu-list',
  styleUrl: './menu-list.css',
  templateUrl: './menu-list.html',
})
export class MenuList {
  /** Gestion de role temporaire */
  readonly role = input.required<AccessRole>();

  protected readonly items = MENU_ENTRIES;
}
