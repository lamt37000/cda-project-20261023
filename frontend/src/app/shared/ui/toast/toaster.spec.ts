import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ToastService } from './toast.service';
import { Toaster } from './toaster';

describe('Toaster', () => {
  let fixture: ComponentFixture<Toaster>;
  let toastService: ToastService;

  const items = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('li'));

  beforeEach(async () => {
    fixture = TestBed.createComponent(Toaster);
    toastService = TestBed.inject(ToastService);
    await fixture.whenStable();
  });

  it('keeps an empty live region at the bottom right while there is no toast', () => {
    const list: HTMLElement = fixture.nativeElement.querySelector('ol');

    expect(items()).toEqual([]);
    expect(list.getAttribute('aria-live')).toBe('polite');
    expect(list.className).toContain('right-4 bottom-4');
  });

  it('shows each toast with the colors of its type', async () => {
    toastService.success('Cours enregistré.');
    toastService.error("L'enregistrement a échoué.");
    await fixture.whenStable();

    expect(items().map((item) => item.textContent?.trim())).toEqual([
      'Cours enregistré.',
      "L'enregistrement a échoué.",
    ]);
    expect(items()[0].getAttribute('role')).toBe('status');
    expect(items()[0].className).toContain('text-success');
    // An error is announced at once by screen readers.
    expect(items()[1].getAttribute('role')).toBe('alert');
    expect(items()[1].className).toContain('text-destructive');
  });

  it('shows a progress bar that lasts as long as the toast', async () => {
    toastService.success('Cours enregistré.');
    toastService.error("L'enregistrement a échoué.");
    await fixture.whenStable();

    const bars = items().map((item) => item.querySelector<HTMLElement>('.toast-progress'));
    expect(bars[0]?.style.animationDuration).toBe('5000ms');
    expect(bars[1]?.style.animationDuration).toBe('8000ms');
    expect(bars[0]?.getAttribute('aria-hidden')).toBe('true');
  });

  it('removes a toast with its close button', async () => {
    toastService.info('Information.');
    await fixture.whenStable();

    fixture.nativeElement.querySelector('button[aria-label="Fermer la notification"]').click();
    await fixture.whenStable();

    expect(items()).toEqual([]);
    expect(toastService.toasts()).toEqual([]);
  });
});
