import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Auth } from '../core/auth.service';
import { I18n } from '../core/i18n.service';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { NAV } from './nav';

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TPipe, Icon],
  template: `
    <div class="shell">
      <aside class="side" [class.open]="menuOpen()" aria-label="Main navigation">
        <a class="brand" [routerLink]="auth.homeUrl()">
          <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
            <circle cx="16" cy="16" r="3.2" fill="#f2a22c" />
            <path d="M9 16a7 7 0 0 1 7-7M23 16a7 7 0 0 1-7 7" fill="none" stroke="#f2a22c" stroke-width="2" stroke-linecap="round" />
            <path d="M4.5 16A11.5 11.5 0 0 1 16 4.5M27.5 16A11.5 11.5 0 0 1 16 27.5" fill="none" stroke="#9fb3d6" stroke-width="2" stroke-linecap="round" opacity=".7" />
          </svg>
          <span><strong>NEXUS</strong><small>{{ 'app.tagline' | t }}</small></span>
        </a>

        <nav>
          @for (group of groups(); track group.key) {
            <div class="group">{{ group.key | t }}</div>
            @for (item of group.items; track item.path) {
              <a [routerLink]="item.path" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: item.exact }" (click)="menuOpen.set(false)">
                <app-icon [name]="item.icon" /> <span>{{ item.key | t }}</span>
              </a>
            }
          }
        </nav>

        <div class="side-foot">
          <div class="who">
            <strong>{{ auth.user()?.fullName }}</strong>
            <small>{{ 'role.' + auth.user()?.role | t }}</small>
          </div>
        </div>
      </aside>

      <div class="main">
        <header class="top">
          <button class="btn btn-ghost menu" type="button" (click)="menuOpen.set(!menuOpen())" [attr.aria-label]="'common.menu' | t">
            <app-icon name="menu" />
          </button>
          <span class="spacer"></span>
          <button class="btn btn-sm" type="button" (click)="i18n.toggle()" [attr.aria-label]="'common.language' | t">
            <app-icon name="globe" /> {{ i18n.lang() === 'ar' ? 'English' : 'العربية' }}
          </button>
          <button class="btn btn-sm" type="button" (click)="auth.logout()">
            <app-icon name="logout" /> {{ 'common.signOut' | t }}
          </button>
        </header>
        <main class="content"><router-outlet /></main>
      </div>

      @if (menuOpen()) { <div class="scrim" (click)="menuOpen.set(false)"></div> }
    </div>
  `,
  styles: [`
    .shell { display: grid; grid-template-columns: 256px minmax(0, 1fr); min-height: 100vh; }
    .side { background: var(--ink); color: #c9d4e8; display: flex; flex-direction: column; position: sticky; top: 0; height: 100vh; z-index: 40; }
    .brand { display: flex; align-items: center; gap: 0.7rem; padding: 1.15rem 1.2rem; color: #fff; text-decoration: none; border-bottom: 1px solid var(--ink-2); }
    .brand:hover { text-decoration: none; }
    .brand strong { display: block; letter-spacing: 0.18em; font-size: 1.02rem; }
    .brand small { display: block; color: #8fa3c7; font-size: 0.72rem; }
    nav { flex: 1; overflow-y: auto; padding: 0.6rem 0.7rem 1rem; }
    .group { font-size: 0.68rem; letter-spacing: 0.1em; text-transform: uppercase; color: #6f84ab; padding: 1rem 0.6rem 0.35rem; }
    nav a { display: flex; align-items: center; gap: 0.7rem; padding: 0.55rem 0.7rem; border-radius: 8px; color: #c9d4e8; text-decoration: none; font-weight: 500; font-size: 0.93rem; }
    nav a:hover { background: var(--ink-2); color: #fff; }
    nav a.active { background: var(--ink-3); color: #fff; box-shadow: inset 3px 0 0 var(--accent); }
    :host-context([dir='rtl']) nav a.active { box-shadow: inset -3px 0 0 var(--accent); }
    .side-foot { padding: 0.9rem 1.2rem; border-top: 1px solid var(--ink-2); }
    .who strong { display: block; color: #fff; font-size: 0.9rem; }
    .who small { color: #8fa3c7; }
    .main { min-width: 0; display: flex; flex-direction: column; }
    .top { display: flex; align-items: center; gap: 0.6rem; padding: 0.6rem 1.4rem; background: #fff; border-bottom: 1px solid var(--line); position: sticky; top: 0; z-index: 30; }
    .top::after { content: ''; position: absolute; inset-inline: 0; bottom: -1px; height: 2px; background: linear-gradient(90deg, var(--accent), transparent 40%); }
    .menu { display: none; }
    .content { padding: 1.5rem 1.6rem 3rem; max-width: 1480px; width: 100%; margin-inline: auto; }
    .scrim { position: fixed; inset: 0; background: rgba(10, 18, 32, 0.5); z-index: 35; }
    @media (max-width: 960px) {
      .shell { grid-template-columns: 1fr; }
      .side { position: fixed; inset-block: 0; inset-inline-start: 0; width: 270px; transform: translateX(-105%); transition: transform 0.2s; }
      :host-context([dir='rtl']) .side { transform: translateX(105%); }
      .side.open { transform: none; }
      .menu { display: inline-flex; }
      .content { padding: 1.1rem 1rem 2.5rem; }
    }
  `],
})
export class Shell {
  protected readonly auth = inject(Auth);
  protected readonly i18n = inject(I18n);
  protected readonly menuOpen = signal(false);

  protected readonly groups = computed(() => {
    const role = this.auth.role();
    return NAV
      .map((group) => ({ ...group, items: group.items.filter((item) => !!role && item.roles.includes(role)) }))
      .filter((group) => group.items.length > 0);
  });
}
