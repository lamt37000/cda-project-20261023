import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { Auth } from '../../auth/auth';
import { apiErrorInterceptor, throwOnConflict } from './api-error.interceptor';

describe('apiErrorInterceptor', () => {
  const auth = { user: vi.fn(), signOut: vi.fn() };
  const router = { navigateByUrl: vi.fn() };
  const toast = { error: vi.fn() };
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: Auth, useValue: auth },
        { provide: Router, useValue: router },
        { provide: ToastService, useValue: toast },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  function fail(status: number): void {
    backend.expectOne('/api/test').flush(null, { status, statusText: 'Error' });
  }

  it('signs out and opens the sign-in page on a 401', async () => {
    auth.user.mockReturnValue({ id: 1 });
    const result = firstValueFrom(http.get('/api/test'));
    fail(401);

    await expect(result).rejects.toMatchObject({ status: 401 });
    expect(auth.signOut).toHaveBeenCalledOnce();
    expect(toast.error).toHaveBeenCalledOnce();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/sign-in');
  });

  it('does not sign out on a 401 without a session', async () => {
    auth.user.mockReturnValue(null);
    const result = firstValueFrom(http.get('/api/test'));
    fail(401);

    await expect(result).rejects.toMatchObject({ status: 401 });
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('rejects with the given error on a 409', async () => {
    const conflict = new Error('used');
    const result = firstValueFrom(
      http.post('/api/test', {}, { context: throwOnConflict(conflict) }),
    );
    fail(409);

    await expect(result).rejects.toBe(conflict);
  });

  it('keeps the other errors and the session', async () => {
    auth.user.mockReturnValue({ id: 1 });
    const result = firstValueFrom(http.get('/api/test'));
    fail(500);

    await expect(result).rejects.toMatchObject({ status: 500 });
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});
