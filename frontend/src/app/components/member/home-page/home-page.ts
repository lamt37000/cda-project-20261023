import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { BOOKING_STATUS_LABELS } from '../../../models/booking.models';
import { CURRENT_MEMBER_ID } from '../../../models/person.models';
import { ActivityMock } from '../../../services/mock/activity-mock';
import { BookingMock } from '../../../services/mock/booking-mock';
import { CourseMock } from '../../../services/mock/course-mock';
import { EquipmentMock } from '../../../services/mock/equipment-mock';
import { GoalMock } from '../../../services/mock/goal-mock';
import { PersonMock } from '../../../services/mock/person-mock';
import { PersonSubscriptionMock } from '../../../services/mock/person-subscription-mock';
import { RoomMock } from '../../../services/mock/room-mock';
import { SessionMock } from '../../../services/mock/session-mock';
import { SubscriptionMock } from '../../../services/mock/subscription-mock';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { ContainerHeader } from '../../Shared/container-header/container-header';
import { GoalCard } from './goal-card/goal-card';
import {
  computeGoalProgress,
  formatDay,
  formatFullDate,
  formatTime,
  parseDate,
  TODAY,
} from './member-home.utils';
import { ActivityRow, RecentActivities } from './recent-activities/recent-activities';
import { BookingRow, UpcomingBookings } from './upcoming-bookings/upcoming-bookings';

const RECENT_ACTIVITIES_COUNT = 3;

/** Member home: goal result, next session, subscription, bookings and recent activity (#53). */
@Component({
  imports: [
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
  // Only the current member's rows are read (until there is a backend and a session).
  private readonly personId = CURRENT_MEMBER_ID;
  private readonly today = inject(TODAY);

  private readonly activityMock = inject(ActivityMock);
  private readonly bookingMock = inject(BookingMock);
  private readonly courseMock = inject(CourseMock);
  private readonly equipmentMock = inject(EquipmentMock);
  private readonly goalMock = inject(GoalMock);
  private readonly personMock = inject(PersonMock);
  private readonly personSubscriptionMock = inject(PersonSubscriptionMock);
  private readonly roomMock = inject(RoomMock);
  private readonly sessionMock = inject(SessionMock);
  private readonly subscriptionMock = inject(SubscriptionMock);

  protected readonly statusLabels = BOOKING_STATUS_LABELS;

  private readonly activities = computed(() => this.activityMock.forPerson(this.personId));

  protected readonly goalProgress = computed(() => {
    const goal = this.goalMock.currentFor(this.personId);
    return goal ? computeGoalProgress(goal, this.activities(), this.today) : undefined;
  });

  /** Not cancelled bookings of planned sessions, soonest first. */
  private readonly upcoming = computed(() =>
    this.bookingMock
      .forPerson(this.personId)
      .filter((booking) => booking.status !== 'CANCELLED')
      .flatMap((booking) => {
        const session = this.sessionMock.getById(booking.sessionId);
        return session?.status === 'PLANNED' ? [{ booking, session }] : [];
      })
      .sort((a, b) => a.session.startDatetime.localeCompare(b.session.startDatetime)),
  );

  protected readonly bookingRows = computed<BookingRow[]>(() =>
    this.upcoming().map(({ booking, session }) => ({
      id: booking.id,
      course: this.courseMock.getById(session.courseId)?.name ?? '',
      when: `${formatDay(session.startDatetime)} · ${formatTime(session.startDatetime)}`,
      room: this.roomMock.getById(session.roomId)?.label ?? '',
      status: booking.status,
    })),
  );

  protected readonly nextSession = computed(() => {
    const next = this.upcoming()[0];
    if (!next) {
      return undefined;
    }
    const { session } = next;
    const coach = this.personMock.getById(session.professorId);
    return {
      status: next.booking.status,
      course: this.courseMock.getById(session.courseId)?.name ?? '',
      details: [
        formatDay(session.startDatetime, true),
        formatTime(session.startDatetime),
        this.roomMock.getById(session.roomId)?.label ?? '',
      ].join(' · '),
      coach: coach ? `${coach.firstName} ${coach.lastName.charAt(0)}.` : '',
    };
  });

  protected readonly subscription = computed(() => {
    const current = this.personSubscriptionMock.currentFor(this.personId);
    if (!current) {
      return undefined;
    }
    return {
      name: this.subscriptionMock.getById(current.subscriptionId)?.name ?? '',
      endDate: formatFullDate(current.endDate),
    };
  });

  protected readonly activityRows = computed<ActivityRow[]>(() =>
    [...this.activities()]
      .sort((a, b) => parseDate(b.date).getTime() - parseDate(a.date).getTime())
      .slice(0, RECENT_ACTIVITIES_COUNT)
      .map((activity) => {
        const equipment = activity.equipmentIds
          .map((id) => this.equipmentMock.getById(id)?.name)
          .filter((name) => name !== undefined);
        return {
          id: activity.id,
          title: activity.title,
          details: [
            formatDay(activity.date),
            `${activity.durationMinutes} min`,
            `ressenti ${activity.effort}/5`,
            ...equipment,
          ].join(' · '),
        };
      }),
  );
}
