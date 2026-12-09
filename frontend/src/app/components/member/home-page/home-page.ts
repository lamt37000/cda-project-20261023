import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { BOOKING_STATUS_LABELS } from '../../../models/booking.models';
import { ContainerHeader } from '../../Shared/container-header/container-header';
import { GoalCard } from './goal-card/goal-card';
import { MemberHomeData } from './member-home-data';
import { RecentActivities } from './recent-activities/recent-activities';
import { UpcomingBookings } from './upcoming-bookings/upcoming-bookings';

/** Member home: goal, next session, subscription, bookings and recent activity (#53). */
@Component({
  imports: [
    DatePipe,
    RouterLink,
    NgIcon,
    HlmBadgeImports,
    HlmCardImports,
    ContainerHeader,
    GoalCard,
    UpcomingBookings,
    RecentActivities,
  ],
  providers: [provideIcons({ lucideCheck })],
  selector: 'app-home-page',
  templateUrl: './home-page.html',
})
export class HomePage {
  protected readonly data = inject(MemberHomeData);
  protected readonly statusLabels = BOOKING_STATUS_LABELS;
}
