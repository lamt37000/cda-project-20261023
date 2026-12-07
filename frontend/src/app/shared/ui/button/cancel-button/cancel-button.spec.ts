import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CancelButton } from './cancel-button';

describe('CancelButton', () => {
  let fixture: ComponentFixture<CancelButton>;
  let button: HTMLButtonElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CancelButton],
    }).compileComponents();

    fixture = TestBed.createComponent(CancelButton);
    await fixture.whenStable();
    button = fixture.nativeElement.querySelector('button');
  });

  it('should display the default label', () => {
    expect(button.textContent?.trim()).toBe('Annuler');
  });

  it('should display the given label', async () => {
    fixture.componentRef.setInput('label', 'Envoyer');
    await fixture.whenStable();
    expect(button.textContent?.trim()).toBe('Envoyer');
  });

  it('should emit clicked on click', () => {
    const spy = vi.fn();
    fixture.componentInstance.clicked.subscribe(spy);
    button.click();
    expect(spy).toHaveBeenCalledOnce();
  });

  it('should not emit clicked when disabled', async () => {
    const spy = vi.fn();
    fixture.componentInstance.clicked.subscribe(spy);
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();
    button.click();
    expect(button.disabled).toBe(true);
    expect(spy).not.toHaveBeenCalled();
  });

  it('should be disabled while loading', async () => {
    fixture.componentRef.setInput('loading', true);
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
  });
<<<<<<< HEAD

  it('should use the Spartan button with its colors', () => {
    expect(button.dataset['slot']).toBe('button');
    expect(button.classList).toContain('bg-brand-night');
  });
=======
>>>>>>> 40ad132479cf302582d7194225d12079a251234a
});
