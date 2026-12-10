import { formatDate } from '@angular/common';
import { Component, computed, inject, LOCALE_ID, resource, signal } from '@angular/core';
import {
  SESSION_STATUS_LABELS,
  SessionListItem,
  SessionStatus,
} from '../../../models/session.models';
import { SessionService } from '../../../services/data/session/session.service';
import {
  DataTable,
  DataTableColumn,
  DataTableTone,
} from '../../../shared/ui/data-table/data-table';

type SessionRow = {
  id: number;
  date: string;
  time: string;
  course: string;
  room: string;
  duration: string;
  status: string;
};

function toRow(session: SessionListItem, locale: string): SessionRow {
  const time = (value: string) => formatDate(value, 'HH:mm', locale);
  return {
    id: session.id,
    date: formatDate(session.date, 'dd/MM/yyyy', locale),
    time: `${time(session.startAt)} - ${time(session.endAt)}`,
    course: session.courseTitle,
    room: session.room,
    duration: `${session.duration} min`,
    status: SESSION_STATUS_LABELS[session.status as SessionStatus],
  };
}

function statusTone(label: string): DataTableTone {
  switch (label) {
    case SESSION_STATUS_LABELS.DONE:
      return 'success';
    case SESSION_STATUS_LABELS.CANCELLED:
      return 'danger';
    default:
      return 'warning';
  }
}

@Component({
  imports: [DataTable],
  selector: 'app-sessions',
  templateUrl: './sessions.html',
})
export class Sessions {
  private readonly sessionService = inject(SessionService);
  private readonly locale = inject(LOCALE_ID);

  protected readonly pageSize = 10;
  protected readonly page = signal(1);

  private readonly sessions = resource({ loader: () => this.sessionService.getAll() });
  private readonly items = computed(() => (this.sessions.hasValue() ? this.sessions.value() : []));

  protected readonly total = computed(() => this.items().length);
  protected readonly rows = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.items()
      .slice(start, start + this.pageSize)
      .map((session) => toRow(session, this.locale));
  });
  protected readonly loadFailed = computed(() => this.sessions.error() !== undefined);
  protected readonly emptyMessage = computed(() =>
    this.sessions.isLoading() ? 'Chargement...' : 'Aucune séance trouvée.',
  );

  protected readonly columns: DataTableColumn<SessionRow>[] = [
    { accessorKey: 'date', header: 'Date', style: { width: '140px' } },
    { accessorKey: 'time', header: 'Horaire', style: { width: '160px' } },
    { accessorKey: 'course', header: 'Cours', style: { cellClass: 'font-semibold' } },
    { accessorKey: 'room', header: 'Salle' },
    {
      accessorKey: 'duration',
      header: 'Durée',
      style: { width: '120px', cellClass: 'text-muted-foreground' },
    },
    { accessorKey: 'status', header: 'Statut', style: { tone: statusTone } },
  ];
}
