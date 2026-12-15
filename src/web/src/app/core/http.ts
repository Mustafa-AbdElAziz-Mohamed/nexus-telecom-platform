import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from './auth.service';
import { Role } from './models';

/** Adds the JWT to API calls and signs the user out when the token is rejected. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const token = auth.token;
  const isApi = req.url.startsWith('/api/');
  const authorized = token && isApi ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;

  return next(authorized).pipe(
    catchError((error: unknown) => {
      const isLogin = req.url.endsWith('/api/auth/login');
      if (error instanceof HttpErrorResponse && error.status === 401 && !isLogin && auth.isSignedIn()) auth.logout();
      return throwError(() => error);
    }),
  );
};

export const authGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  return auth.isSignedIn() ? true : inject(Router).createUrlTree(['/login']);
};

/** Allows the route only for the roles listed in route.data.roles, otherwise sends the user to their own home page. */
export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(Auth);
  const router = inject(Router);
  if (!auth.isSignedIn()) return router.createUrlTree(['/login']);

  const roles = (route.data['roles'] as Role[] | undefined) ?? [];
  return roles.length === 0 || auth.hasRole(...roles) ? true : router.createUrlTree([auth.homeUrl()]);
};
