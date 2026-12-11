import { Component, input } from '@angular/core';
import { provideIcons } from '@ng-icons/core';
import {
  lucideActivity,
  lucideCalendar,
  lucideCalendarCheck,
  lucideChartColumn,
  lucideCreditCard,
  lucideDoorOpen,
  lucideDumbbell,
  lucideHome,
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
      lucideActivity,
      lucideCalendar,
      lucideCalendarCheck,
      lucideChartColumn,
      lucideCreditCard,
      lucideDoorOpen,
      lucideDumbbell,
      lucideHome,
      lucideLayoutDashboard,
      lucideMessageSquare,
      lucideUser,
      lucideUsers,
      lucideWallet,
    }),
  ],
  selector: 'app-menu-list',
  templateUrl: './menu-list.html',
})
export class MenuList {
  /** Gestion de role temporaire */
  readonly role = input.required<AccessRole>();
  /** Icons only, for the collapsed sidebar. */
  readonly collapsed = input(false);

  protected readonly items = MENU_ENTRIES;
}
