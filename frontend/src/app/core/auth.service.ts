import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, catchError, finalize, map, of, tap, timeout } from 'rxjs';
import { ApiService } from './api.service';
import { AuthUser, UserRole } from './types';

interface LoginResponse {
  token: string;
  user: AuthUser;
}

interface MeResponse {
  user: AuthUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly userSubject = new BehaviorSubject<AuthUser | null>(null);
  private readonly loadingSubject = new BehaviorSubject<boolean>(true);

  readonly user$ = this.userSubject.asObservable();
  readonly loading$ = this.loadingSubject.asObservable();

  constructor(private readonly api: ApiService) {
    this.bootstrap();
  }

  get currentUser(): AuthUser | null {
    return this.userSubject.value;
  }

  get isLoading(): boolean {
    return this.loadingSubject.value;
  }

  hasRole(roles: UserRole[]): boolean {
    return Boolean(this.currentUser && roles.includes(this.currentUser.role));
  }

  bootstrap(): void {
    const token = localStorage.getItem('token');

    if (!token) {
      this.loadingSubject.next(false);
      return;
    }

    this.api
      .get<MeResponse>('/auth/me')
      .pipe(
        timeout(10000),
        tap((resp) => this.userSubject.next(resp.user)),
        catchError(() => {
          localStorage.removeItem('token');
          this.userSubject.next(null);
          return of(null);
        }),
        finalize(() => this.loadingSubject.next(false)),
      )
      .subscribe();
  }

  login(email: string, password: string): Observable<AuthUser> {
    this.loadingSubject.next(true);

    return this.api.post<LoginResponse>('/auth/login', { email, password }).pipe(
      timeout(10000),
      tap((resp) => {
        localStorage.setItem('token', resp.token);
        this.userSubject.next(resp.user);
      }),
      map((resp) => resp.user),
      finalize(() => this.loadingSubject.next(false)),
    );
  }

  applySession(token: string, user: AuthUser): void {
    localStorage.setItem('token', token);
    this.userSubject.next(user);
    this.loadingSubject.next(false);
  }

  logout(): void {
    localStorage.removeItem('token');
    this.userSubject.next(null);
  }
}
