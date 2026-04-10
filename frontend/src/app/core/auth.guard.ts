import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { filter, map, take } from 'rxjs';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  if (auth.currentUser) {
    return true;
  }

  // Avoid redirect races after page refresh: wait for bootstrap (/auth/me) to finish.
  if (auth.isLoading) {
    return auth.loading$.pipe(
      filter((loading) => !loading),
      take(1),
      map(() => (auth.currentUser ? true : router.createUrlTree(['/login']))),
    );
  }

  return router.createUrlTree(['/login']);
};
