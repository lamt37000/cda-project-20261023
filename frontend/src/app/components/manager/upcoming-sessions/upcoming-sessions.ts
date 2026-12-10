import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmCardImports } from '@spartan-ng/helm/card';
import { HlmTableImports } from '@spartan-ng/helm/table';
import {
  createColumnHelper,
  FlexRender,
  injectTable,
  tableFeatures,
} from '@tanstack/angular-table';
import { CourseMock } from '../../../services/mock/course-mock';
import { PersonMock } from '../../../services/mock/person-mock';
import { RoomMock } from '../../../services/mock/room-mock';
import { SessionMock } from '../../../services/mock/session-mock';

/** One line of the table: a planned session with its labels resolved. */
type UpcomingSessionRow = {
  id: number;
  time: string;
  course: string;
  professor: string;
  room: string;
};

const TIME = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });

const features = tableFeatures({});
const column = createColumnHelper<typeof features, UpcomingSessionRow>();
const columns = column.columns([
  column.accessor('time', { header: 'Heure' }),
  column.accessor('course', { header: 'Cours' }),
  column.accessor('professor', { header: 'Professeur' }),
  column.accessor('room', { header: 'Salle' }),
]);

/** Dashboard card listing the next planned sessions (Spartan data table). */
@Component({
  selector: 'app-upcoming-sessions',
  imports: [HlmCardImports, HlmTableImports, FlexRender, RouterLink],
  host: { class: 'block' },
  templateUrl: './upcoming-sessions.html',
})
export class UpcomingSessions {
  private readonly sessions = inject(SessionMock);
  private readonly courses = inject(CourseMock);
  private readonly rooms = inject(RoomMock);
  private readonly persons = inject(PersonMock);

  /** Maximum number of sessions shown. */
  readonly limit = input(5);

  protected readonly columnCount = columns.length;

  /** Planned sessions, earliest first, with course, professor and room names. */
  protected readonly rows = computed<UpcomingSessionRow[]>(() =>
    this.sessions
      .items()
      .filter((session) => session.status === 'PLANNED')
      .sort((a, b) => a.startDatetime.localeCompare(b.startDatetime))
      .slice(0, this.limit())
      .map((session) => {
        const professor = this.persons.getById(session.professorId);
        return {
          id: session.id,
          time: TIME.format(new Date(session.startDatetime)),
          course: this.courses.getById(session.courseId)?.name ?? '–',
          professor: professor ? `${professor.firstName} ${professor.lastName}` : '–',
          room: this.rooms.getById(session.roomId)?.label ?? '–',
        };
      }),
  );

  protected readonly table = injectTable(() => ({
    features,
    columns,
    data: this.rows(),
    getRowId: (row) => String(row.id),
  }));
}
