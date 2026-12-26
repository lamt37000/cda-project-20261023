import { TestBed } from '@angular/core/testing';
import { provideRouter, Route, UrlTree } from '@angular/router';
import { Auth } from '../services/auth/auth';
import { anonymousGuard, guestGuard, roleGuard, signInRequiredGuard } from './role.guard';

describe('role guards', () => {
  let finishCheck: () => void;
  let auth: { ready: Promise<void>; hasAnyRole: ReturnType<typeof vi.fn>; user: () => unknown };

  beforeEach(() => {
    auth = {
      ready: new Promise<void>((resolve) => (finishCheck = resolve)),
      hasAnyRole: vi.fn(() => true),
      user: () => ({ id: 1 }),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: Auth, useValue: auth }],
    });
  });

  const run = (guard: ReturnType<typeof roleGuard>) =>
    TestBed.runInInjectionContext(() =>
      guard({} as Route, [], {} as Parameters<typeof guard>[2]),
    ) as Promise<boolean | UrlTree>;

  it('waits for the saved session check before reading the roles', async () => {
    const result = run(roleGuard(['MANAGER']));
    await Promise.resolve();
    expect(auth.hasAnyRole).not.toHaveBeenCalled();
    finishCheck();
    expect(await result).toBe(true);
    expect(auth.hasAnyRole).toHaveBeenCalledWith(['MANAGER']);
  });

  it('refuses a user without one of the roles', async () => {
    auth.hasAnyRole.mockReturnValue(false);
    finishCheck();
    expect(await run(roleGuard(['MANAGER']))).toBe(false);
  });

  it('lets a signed-in user fall through the anonymous pages to their space', async () => {
    const result = run(anonymousGuard);
    finishCheck();
    expect(await result).toBe(false);
  });

  it('opens the anonymous pages to a visitor', async () => {
    auth.user = () => null;
    finishCheck();
    expect(await run(anonymousGuard)).toBe(true);
  });

  it('sends a visitor to the sign-in page and lets a signed-in user fall through', async () => {
    finishCheck();
    expect(await run(signInRequiredGuard)).toBe(false);
    auth.user = () => null;
    expect(String(await run(signInRequiredGuard))).toBe('/sign-in');
  });

  it('sends a signed-in user away from the guest pages once the session is checked', async () => {
    const result = run(guestGuard);
    finishCheck();
    expect(String(await result)).toBe('/');
  });
});
