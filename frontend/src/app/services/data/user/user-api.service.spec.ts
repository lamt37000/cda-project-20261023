import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UserListItem } from '../../../models/user-list.models';
import { UserApiService } from './user-api.service';

const USER: UserListItem = {
  id: 1,
  lastName: 'Dupont',
  firstName: 'Jean',
  email: 'jean.dupont@mail.fr',
  role: 'Adhérent',
  personActive: true,
  userActive: true,
};

describe('UserApiService', () => {
  let service: UserApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(UserApiService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets the users from GET /api/users', async () => {
    const result = service.getAll();

    http.expectOne({ method: 'GET', url: '/api/users' }).flush([USER]);

    expect(await result).toEqual([USER]);
  });

  it('gets one user from GET /api/users/:id', async () => {
    const result = service.getById(1);

    http.expectOne({ method: 'GET', url: '/api/users/1' }).flush(USER);

    expect(await result).toEqual(USER);
  });

  it('resolves undefined on a 404', async () => {
    const result = service.getById(99);

    http.expectOne('/api/users/99').flush('Not found', { status: 404, statusText: 'Not Found' });

    expect(await result).toBeUndefined();
  });

  it('rejects on any other error', async () => {
    const result = service.getAll();

    http.expectOne('/api/users').flush('Error', { status: 500, statusText: 'Server Error' });

    await expect(result).rejects.toMatchObject({ status: 500 });
  });

  it('creates a user with POST /api/users', async () => {
    const data = {
      lastName: 'Dupont',
      firstName: 'Jean',
      email: USER.email,
      role: USER.role,
      personActive: true,
      userActive: true,
    };
    const result = service.create(data);

    const request = http.expectOne({ method: 'POST', url: '/api/users' });
    expect(request.request.body).toEqual(data);
    request.flush(USER);

    expect(await result).toEqual(USER);
  });

  it('updates a user with PATCH /api/users/:id', async () => {
    const result = service.update(1, { firstName: 'Jeanne' });

    const request = http.expectOne({ method: 'PATCH', url: '/api/users/1' });
    expect(request.request.body).toEqual({ firstName: 'Jeanne' });
    request.flush({ ...USER, firstName: 'Jeanne' });

    expect(await result).toMatchObject({ firstName: 'Jeanne' });
  });
});
