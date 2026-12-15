import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { Api } from './api.service';
import { LoginResponse, Role, UserInfo } from './models';

const TOKEN_KEY = 'nexus.token';
const USER_KEY = 'nexus.user';
const EXPIRES_KEY = 'nexus.expires';

/** The page each role lands on after signing in. */
export const HOME_BY_ROLE: Record<Role, string> = {
  Admin: '/dashboard',
  Billing: '/billing',
  Noc: '/noc',
  Enterprise: '/enterprise',
  Customer: '/portal',
};

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly api = inject(Api);
  private readonly router = inject(Router);

  private readonly _user = signal<UserInfo | null>(this.restore());
  readonly user = this._user.asReadonly();
  readonly isSignedIn = computed(() => this._user() !== null);
  readonly role = computed(() => this._user()?.role ?? null);

  get token(): string | null {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  }

  login(email: string, password: string) {
    return this.api.login(email, password).pipe(tap((res) => this.store(res)));
  }

  logout(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(EXPIRES_KEY);
    } catch { /* storage may be unavailable */ }
    this._user.set(null);
    void this.router.navigateByUrl('/login');
  }

  hasRole(...roles: Role[]): boolean {
    const role = this._user()?.role;
    return !!role && roles.includes(role);
  }

  homeUrl(): string {
    const role = this._user()?.role;
    return role ? HOME_BY_ROLE[role] : '/login';
  }

  private store(res: LoginResponse): void {
    try {
      localStorage.setItem(TOKEN_KEY, res.token);
      localStorage.setItem(USER_KEY, JSON.stringify(res.user));
      localStorage.setItem(EXPIRES_KEY, res.expiresAt);
    } catch { /* storage may be unavailable */ }
    this._user.set(res.user);
  }

  private restore(): UserInfo | null {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const raw = localStorage.getItem(USER_KEY);
      const expires = localStorage.getItem(EXPIRES_KEY);
      if (!token || !raw) return null;
      if (expires && new Date(expires).getTime() <= Date.now()) return null;
      return JSON.parse(raw) as UserInfo;
    } catch {
      return null;
    }
  }
}
