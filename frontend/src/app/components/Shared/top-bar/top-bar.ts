import { Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideBell, lucideSearch } from '@ng-icons/lucide';
import { UserMock } from '../../../services/user-mock';
import { UserTag } from '../user-tag/user-tag';

@Component({
  imports: [NgIcon, UserTag],
  providers: [provideIcons({ lucideBell, lucideSearch })],
  selector: 'app-top-bar',
  templateUrl: './top-bar.html',
})
export class TopBar {
  protected readonly user = inject(UserMock).user;

  readonly showSearch = input(true);
  /** Number of unread notifications: a red badge is shown when it is greater than 0. */
  readonly nbNotification = input(0);

  protected readonly badgeText = computed(() =>
    this.nbNotification() > 99 ? '99+' : String(this.nbNotification()),
  );
  protected readonly bellLabel = computed(() =>
    this.nbNotification() > 0
      ? `Notifications, ${this.nbNotification()} non lue(s)`
      : 'Notifications',
  );
}
