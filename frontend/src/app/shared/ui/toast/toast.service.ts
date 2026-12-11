import { Service, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info';

export type Toast = {
  id: number;
  type: ToastType;
  message: string;
  /** Time on screen, in milliseconds (shown by the progress bar of the toast). */
  duration: number;
};

/** How long a toast stays on screen, in milliseconds. Errors stay longer to leave time to read them. */
export const TOAST_DURATIONS: Record<ToastType, number> = {
  success: 5000,
  info: 5000,
  error: 8000,
};

/**
 * Shows short messages (toasts) at the bottom right of the screen, from any component:
 *
 * ```ts
 * private readonly toast = inject(ToastService);
 * this.toast.success('Cours enregistré.');
 * this.toast.error("L'enregistrement a échoué.");
 * ```
 *
 * The `<app-toaster />` placed in `app.html` displays them.
 */
@Service()
export class ToastService {
  private readonly list = signal<Toast[]>([]);
  private nextId = 1;

  /** Toasts on screen, the oldest first. */
  readonly toasts = this.list.asReadonly();

  success(message: string): void {
    this.show('success', message);
  }

  error(message: string): void {
    this.show('error', message);
  }

  info(message: string): void {
    this.show('info', message);
  }

  /** Removes a toast: when its close button is clicked or when its time is up. */
  dismiss(id: number): void {
    this.list.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }

  private show(type: ToastType, message: string): void {
    const toast: Toast = { id: this.nextId++, type, message, duration: TOAST_DURATIONS[type] };
    this.list.update((toasts) => [...toasts, toast]);
    setTimeout(() => this.dismiss(toast.id), toast.duration);
  }
}
