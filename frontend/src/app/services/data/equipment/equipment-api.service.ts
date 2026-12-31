import { HttpClient, HttpParams } from '@angular/common/http';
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
import { throwOnConflict } from '../api/api-error.interceptor';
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

  getById(id: number): Promise<Equipment> {
    return firstValueFrom(this.http.get<Equipment>(`${this.url}/${id}`));
  }

  create(data: EquipmentInput): Promise<Equipment> {
    const context = throwOnConflict(new DuplicateEquipmentCodeError(data.code));
    return firstValueFrom(this.http.post<Equipment>(this.url, data, { context }));
  }

  update(id: number, data: EquipmentInput): Promise<Equipment> {
    const context = throwOnConflict(new DuplicateEquipmentCodeError(data.code));
    return firstValueFrom(this.http.patch<Equipment>(`${this.url}/${id}`, data, { context }));
  }

  delete(id: number): Promise<void> {
    const context = throwOnConflict(new EquipmentInUseError(id));
    return firstValueFrom(this.http.delete<void>(`${this.url}/${id}`, { context }));
  }
}
