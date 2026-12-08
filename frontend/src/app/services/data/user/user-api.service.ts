import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { UserListItem } from '../../../models/user-list.models';
import { API_BASE_URL } from '../api/api-config';
import { UserService } from './user.service';

@Service()
export class UserApiService extends UserService {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_BASE_URL)}/users`;

  getAll(): Promise<UserListItem[]> {
    return firstValueFrom(this.http.get<UserListItem[]>(this.url));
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
