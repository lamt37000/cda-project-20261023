import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Page } from '../../../models/page.models';
import {
  Subscription,
  SubscriptionInput,
  SubscriptionSearch,
} from '../../../models/subscription.models';
import { API_BASE_URL } from '../api/api-config';
import { DuplicateSubscriptionCodeError, SubscriptionService } from './subscription.service';

@Service()
export class SubscriptionApiService extends SubscriptionService {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/subscriptions`;

  search({ page, pageSize, activeOnly }: SubscriptionSearch): Promise<Page<Subscription>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (activeOnly) {
      params = params.set('activeOnly', true);
    }
    return firstValueFrom(this.http.get<Page<Subscription>>(this.url, { params }));
  }

  async getById(id: number): Promise<Subscription | undefined> {
    try {
      return await firstValueFrom(this.http.get<Subscription>(`${this.url}/${id}`));
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        return undefined;
      }
      throw error;
    }
  }

  create(data: SubscriptionInput): Promise<Subscription> {
    return withDuplicateCode(
      firstValueFrom(this.http.post<Subscription>(this.url, data)),
      data.code,
    );
  }

  update(id: number, changes: Partial<SubscriptionInput>): Promise<Subscription> {
    return withDuplicateCode(
      firstValueFrom(this.http.patch<Subscription>(`${this.url}/${id}`, changes)),
      changes.code ?? '',
    );
  }
}

/** The API answers 409 Conflict when the code is already used. */
async function withDuplicateCode<T>(request: Promise<T>, code: string): Promise<T> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof HttpErrorResponse && error.status === 409) {
      throw new DuplicateSubscriptionCodeError(code);
    }
    throw error;
  }
}
