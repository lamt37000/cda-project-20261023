import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Page } from '../../../models/page.models';
import { PaymentListItem, PaymentSearch } from '../../../models/payment.models';
import { API_BASE_URL } from '../api/api-config';
import { PaymentService } from './payment.service';

@Service()
export class PaymentApiService extends PaymentService {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/payments`;

  search({
    order,
    status,
    date,
    member,
    page,
    pageSize,
  }: PaymentSearch): Promise<Page<PaymentListItem>> {
    let params = new HttpParams().set('order', order).set('page', page).set('pageSize', pageSize);
    // Only the filters that are set are sent.
    if (status) {
      params = params.set('status', status);
    }
    if (date) {
      params = params.set('date', date);
    }
    if (member?.trim()) {
      params = params.set('member', member.trim());
    }
    return firstValueFrom(this.http.get<Page<PaymentListItem>>(this.url, { params }));
  }
}
