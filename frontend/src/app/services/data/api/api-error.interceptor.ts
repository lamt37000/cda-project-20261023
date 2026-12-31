import {
  HttpContext,
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { Auth } from '../../auth/auth';

const CONFLICT_ERROR = new HttpContextToken<Error | null>(() => null);

export const throwOnConflict = (error: Error) => new HttpContext().set(CONFLICT_ERROR, error);

export const apiErrorInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const toast = inject(ToastService);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && auth.user()) {
        auth.signOut();
        toast.error('Votre session a expiré, reconnectez-vous.');
        router.navigateByUrl('/sign-in');
      }
      const conflict = error.status === 409 ? request.context.get(CONFLICT_ERROR) : null;
      return throwError(() => conflict ?? error);
    }),
  );
};
