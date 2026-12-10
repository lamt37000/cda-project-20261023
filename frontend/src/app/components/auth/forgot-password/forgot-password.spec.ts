import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ForgotPassword } from './forgot-password';

describe('ForgotPassword', () => {
  let fixture: ComponentFixture<ForgotPassword>;
  let element: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ForgotPassword],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ForgotPassword);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('explains that password reset is unavailable and links back to sign-in', () => {
    expect(element.querySelector('h1')?.textContent).toContain('Mot de passe oublié');
    expect(element.textContent).toContain(
      'La réinitialisation du mot de passe n’est pas encore disponible.',
    );
    expect(element.querySelector('a[href="/sign-in"]')?.textContent).toContain(
      'Retour à la connexion',
    );
  });
});
