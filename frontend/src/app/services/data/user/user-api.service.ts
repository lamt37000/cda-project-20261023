import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Page } from '../../../models/page.models';
import { UserListItem, UserSearch } from '../../../models/user-list.models';
import { API_BASE_URL } from '../api/api-config';
import { UserService } from './user.service';

@Service()
export class UserApiService extends UserService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = inject(API_BASE_URL);
  private readonly url = `${this.baseUrl}/users`;

  getAll(): Promise<UserListItem[]> {
    return firstValueFrom(this.http.get<UserListItem[]>(this.url));
  }

  search({ query, role, page, pageSize }: UserSearch): Promise<Page<UserListItem>> {
    let params = new HttpParams().set('page', page).set('pageSize', pageSize);
    if (query) {
      params = params.set('query', query.trim());
    }
    if (role) {
      params = params.set('role', role);
    }
    return firstValueFrom(this.http.get<Page<UserListItem>>(this.url, { params }));
  }

  getRoles(): Promise<string[]> {
    return firstValueFrom(this.http.get<string[]>(`${this.baseUrl}/roles`));
  }

  async getById(id: number): Promise<UserListItem | undefined> {
    try {
      return await firstValueFrom(this.http.get<UserListItem>(`${this.url}/${id}`));
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        return undefined;
      }
      throw error;
    }
  }

  create(data: Omit<UserListItem, 'id'>): Promise<UserListItem> {
    return firstValueFrom(this.http.post<UserListItem>(this.url, data));
  }

  update(id: number, changes: Partial<Omit<UserListItem, 'id'>>): Promise<UserListItem> {
    return firstValueFrom(this.http.patch<UserListItem>(`${this.url}/${id}`, changes));
  }
}
