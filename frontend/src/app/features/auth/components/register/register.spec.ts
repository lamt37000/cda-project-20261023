import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Auth } from '../../../../services/auth/auth';
import { UserService } from '../../../../services/data/user/user.service';
import { Register } from './register';

describe('Register', () => {
  it('should not register an empty form', async () => {
    const register = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: Auth, useValue: { register } },
        { provide: UserService, useValue: { getTitles: async () => [] } },
      ],
    });
    const fixture = TestBed.createComponent(Register);
    await fixture.whenStable();

    fixture.nativeElement.querySelector('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(register).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Le nom est obligatoire.');
  });
});
