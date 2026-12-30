import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  Equipment,
  EquipmentInput,
  EquipmentListItem,
  EquipmentSearch,
} from '../../../models/equipment.models';
import { Page } from '../../../models/page.models';
import { API_BASE_URL } from '../api/api-config';
import {
  DuplicateEquipmentCodeError,
  EquipmentInUseError,
  EquipmentService,
} from './equipment.service';

@Service()
export class EquipmentApiService extends EquipmentService {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/equipment`;

  search({ query, page, pageSize }: EquipmentSearch): Promise<Page<EquipmentListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (query) {
      params = params.set('query', query);
    }
    return firstValueFrom(this.http.get<Page<EquipmentListItem>>(this.url, { params }));
  }

  async getById(id: number): Promise<Equipment | undefined> {
    try {
      return await firstValueFrom(this.http.get<Equipment>(`${this.url}/${id}`));
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        return undefined;
      }
      throw error;
    }
  }

  async create(data: EquipmentInput): Promise<Equipment> {
    try {
      return await firstValueFrom(this.http.post<Equipment>(this.url, data));
    } catch (error) {
      throw toEquipmentError(error, () => new DuplicateEquipmentCodeError(data.code));
    }
  }

  async update(id: number, data: EquipmentInput): Promise<Equipment> {
    try {
      return await firstValueFrom(this.http.patch<Equipment>(`${this.url}/${id}`, data));
    } catch (error) {
      throw toEquipmentError(error, () => new DuplicateEquipmentCodeError(data.code));
    }
  }

  async delete(id: number): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(`${this.url}/${id}`));
    } catch (error) {
      throw toEquipmentError(error, () => new EquipmentInUseError(id));
    }
  }
}

function toEquipmentError(error: unknown, conflictError: () => Error): unknown {
  if (error instanceof HttpErrorResponse && error.status === 409) {
    return conflictError();
  }
  return error;
}
