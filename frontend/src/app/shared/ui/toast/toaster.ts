import { Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleCheck, lucideCircleX, lucideInfo, lucideX } from '@ng-icons/lucide';
import { ToastService, ToastType } from './toast.service';

/** Colors (charte KINETIK, couleurs de statut) and icon of each type of toast. */
const TOAST_STYLES: Record<ToastType, { class: string; icon: string }> = {
  success: { class: 'bg-success-light text-success', icon: 'lucideCircleCheck' },
  error: { class: 'bg-destructive-light text-destructive', icon: 'lucideCircleX' },
  info: { class: 'bg-info-light text-info', icon: 'lucideInfo' },
};

/**
 * Displays the toasts of `ToastService` at the bottom right of the screen.
 * Placed once, in `app.html`.
 *
 * The list is always in the page (even empty) so that screen readers announce
 * the toasts added to it (`aria-live`).
 *
 * While a modal `<dialog>` is open, the browser makes the rest of the page inert:
 * a toast would be visible but could not be closed or read by a screen reader.
 * So an error that happens in an open dialog is shown in the dialog, not in a toast.
 */
@Component({
  selector: 'app-toaster',
  imports: [NgIcon],
  providers: [provideIcons({ lucideCircleCheck, lucideCircleX, lucideInfo, lucideX })],
  templateUrl: './toaster.html',
  // The bar goes from full width to zero; its duration is set on each toast in the template.
  styles: `
    .toast-progress {
      transform-origin: left;
      animation-name: toast-progress;
      animation-timing-function: linear;
      animation-fill-mode: forwards;
    }

    @keyframes toast-progress {
      from {
        transform: scaleX(1);
      }
      to {
        transform: scaleX(0);
      }
    }
  `,
})
export class Toaster {
  protected readonly toastService = inject(ToastService);
  protected readonly styles = TOAST_STYLES;
}
