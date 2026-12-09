import { computed, inject, Service, signal } from '@angular/core';
import { CURRENT_MEMBER_ID } from '../../../models/person.models';
import { BookingMock } from '../../../services/mock/booking-mock';
import { CourseMock } from '../../../services/mock/course-mock';
import { PersonMock } from '../../../services/mock/person-mock';
import { PersonSubscriptionMock } from '../../../services/mock/person-subscription-mock';
import { RoomMock } from '../../../services/mock/room-mock';
import { SessionMock } from '../../../services/mock/session-mock';
import { SubscriptionMock } from '../../../services/mock/subscription-mock';
import { formatDay, formatFullDate, formatTime } from './date-format';
import {
  ActivityRow,
  BookingRow,
  GoalSummary,
  NextSession,
  SubscriptionSummary,
} from './member-home.models';

/**
 * Single source of the member home page data.
 * Replace the content of this service (mocks → API) without touching the cards.
 */
@Service()
export class MemberHomeData {
  // Only the current member's rows are read (until there is a backend and a session).
  private readonly personId = CURRENT_MEMBER_ID;

  private readonly bookingMock = inject(BookingMock);
  private readonly courseMock = inject(CourseMock);
  private readonly personMock = inject(PersonMock);
  private readonly personSubscriptionMock = inject(PersonSubscriptionMock);
  private readonly roomMock = inject(RoomMock);
  private readonly sessionMock = inject(SessionMock);
  private readonly subscriptionMock = inject(SubscriptionMock);

  // TODO(#53): compute from GOALS, GOAL_TYPES and SESSION_HISTORY once the data model is settled
  // (goal type code, activity date). Example values from the mockup until then.
  readonly goal = signal<GoalSummary | undefined>({
    title: 'Objectif de la semaine',
    achieved: 2,
    target: 3,
    unit: 'séances / semaine',
    message: "Plus qu'une séance pour l'atteindre",
  }).asReadonly();

  // TODO(#53): read SESSION_HISTORY once the data model is settled. Example values until then.
  readonly activities = signal<ActivityRow[]>([
    { id: 1, title: 'Cross training', details: 'Lun. 2 nov. · 60 min' },
    { id: 2, title: 'Entraînement libre', details: 'Jeu. 29 oct. · 45 min' },
  ]).asReadonly();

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

  readonly bookings = computed<BookingRow[]>(() =>
    this.upcoming().map(({ booking, session }) => ({
      id: booking.id,
      course: this.courseMock.getById(session.courseId)?.name ?? '',
      when: `${formatDay(session.startDatetime)} · ${formatTime(session.startDatetime)}`,
      room: this.roomMock.getById(session.roomId)?.label ?? '',
      status: booking.status,
    })),
  );

  readonly nextSession = computed<NextSession | undefined>(() => {
    const next = this.upcoming()[0];
    if (!next) {
      return undefined;
    }
    const { booking, session } = next;
    const coach = this.personMock.getById(session.professorId);
    return {
      course: this.courseMock.getById(session.courseId)?.name ?? '',
      details: [
        formatDay(session.startDatetime, true),
        formatTime(session.startDatetime),
        this.roomMock.getById(session.roomId)?.label ?? '',
      ].join(' · '),
      coach: coach ? `${coach.firstName} ${coach.lastName.charAt(0)}.` : '',
      status: booking.status,
    };
  });

  readonly subscription = computed<SubscriptionSummary | undefined>(() => {
    const current = this.personSubscriptionMock.currentFor(this.personId);
    if (!current) {
      return undefined;
    }
    return {
      name: this.subscriptionMock.getById(current.subscriptionId)?.name ?? '',
      endDate: formatFullDate(current.endDate),
    };
  });
}
