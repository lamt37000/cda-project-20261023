import { Component, inject } from '@angular/core';
import { UserMock } from '../../../services/user-mock';
import { ChartCard } from '../../../shared/ui/chart-card/chart-card';

@Component({
  imports: [ChartCard],
  selector: 'app-dasbord',
  templateUrl: './dashbord.html',
})
export class Dashbord {
  protected readonly userMock = inject(UserMock);
}
