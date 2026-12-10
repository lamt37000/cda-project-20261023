import { DatePipe } from '@angular/common';
import { Component, inject, resource } from '@angular/core';
import { SessionService } from '../../../services/data/session/session.service';

@Component({
  imports: [DatePipe],
  selector: 'app-sessions',
  templateUrl: './sessions.html',
})
export class Sessions {
  private readonly sessionService = inject(SessionService);

  protected readonly sessions = resource({ loader: () => this.sessionService.getAll() });
}
