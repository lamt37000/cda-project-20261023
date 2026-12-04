import { Component, inject } from '@angular/core';
import { UserMock } from '../../../services/user-mock';
import { ChartCard } from '../../../shared/ui/chart-card/chart-card';

@Component({
  imports: [ChartCard],
  selector: 'app-dasbord',
  templateUrl: './dashboard.html',
})
export class dashboard {
  protected readonly userMock = inject(UserMock);
}
