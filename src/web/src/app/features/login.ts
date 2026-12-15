import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Auth } from '../core/auth.service';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, SHOW_DEMO_ACCOUNTS } from '../core/config';
import { errorMessage } from '../core/errors';
import { I18n } from '../core/i18n.service';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-login',
  imports: [FormsModule, TPipe, Icon],
  template: `
    <div class="login">
      <section class="hero" aria-hidden="true">
        <svg viewBox="0 0 600 700" preserveAspectRatio="xMidYMid slice" class="net">
          <g stroke="#3b5380" stroke-width="1.2" fill="none" opacity=".8">
            <path d="M80 120 L220 210 L360 130 L520 240 L430 380 L270 340 L220 210" />
            <path d="M270 340 L150 470 L300 560 L430 380" />
            <path d="M150 470 L60 590 M300 560 L420 650 M520 240 L560 120 M360 130 L380 40" />
          </g>
          @for (n of nodes; track $index) {
            <circle [attr.cx]="n[0]" [attr.cy]="n[1]" r="5" fill="#f2a22c" class="node" [style.animation-delay.s]="$index * 0.35" />
            <circle [attr.cx]="n[0]" [attr.cy]="n[1]" r="14" fill="none" stroke="#f2a22c" stroke-width="1" opacity=".25" />
          }
        </svg>
        <div class="hero-text">
          <h1>NEXUS</h1>
          <p>{{ 'login.heroTitle' | t }}</p>
          <ul>
            <li>{{ 'login.point1' | t }}</li>
            <li>{{ 'login.point2' | t }}</li>
            <li>{{ 'login.point3' | t }}</li>
          </ul>
        </div>
      </section>

      <section class="panel">
        <div class="row between">
          <span class="muted small">{{ 'login.demoNote' | t }}</span>
          <button class="btn btn-sm" type="button" (click)="i18n.toggle()"><app-icon name="globe" /> {{ i18n.lang() === 'ar' ? 'English' : 'العربية' }}</button>
        </div>

        <form class="form" (ngSubmit)="submit()" autocomplete="on">
          <h2>{{ 'login.title' | t }}</h2>
          <label class="field">
            <span>{{ 'login.email' | t }}</span>
            <input name="email" type="email" autocomplete="username" [(ngModel)]="email" required />
          </label>
          <label class="field">
            <span>{{ 'login.password' | t }}</span>
            <input name="password" type="password" autocomplete="current-password" [(ngModel)]="password" required />
          </label>
          @if (error()) { <div class="alert bad" role="alert">{{ error() }}</div> }
          <button class="btn btn-primary" type="submit" [disabled]="busy()">{{ (busy() ? 'login.signingIn' : 'login.signIn') | t }}</button>
        </form>

        @if (showDemo) {
          <div class="demo">
            <span class="small muted">{{ 'login.demoAccounts' | t }}</span>
            <div class="chips">
              @for (a of demo; track a.email) {
                <button class="btn btn-sm" type="button" (click)="signInAs(a.email)" [disabled]="busy()">{{ 'role.' + a.role | t }}</button>
              }
            </div>
            <span class="small muted">{{ 'login.demoPassword' | t }}: <span class="mono">{{ demoPassword }}</span></span>
          </div>
        }
      </section>
    </div>
  `,
  styles: [`
    .login { min-height: 100vh; display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); background: #fff; }
    .hero { position: relative; background: var(--ink); color: #fff; overflow: hidden; display: flex; align-items: flex-end; padding: 3rem; }
    .net { position: absolute; inset: 0; width: 100%; height: 100%; }
    .node { animation: pulse 2.8s ease-in-out infinite; }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: .35; } }
    .hero-text { position: relative; max-width: 440px; }
    .hero-text h1 { font-size: 2.6rem; letter-spacing: 0.28em; }
    .hero-text p { font-size: 1.15rem; margin: 0.6rem 0 1.2rem; color: #d4def0; }
    .hero-text ul { margin: 0; padding-inline-start: 1.1rem; color: #9fb3d6; display: grid; gap: 0.4rem; }
    .panel { padding: 2rem clamp(1.2rem, 5vw, 4rem); display: flex; flex-direction: column; justify-content: center; gap: 2rem; }
    .form { display: grid; gap: 1rem; max-width: 420px; width: 100%; }
    .form h2 { font-size: 1.5rem; }
    .demo { max-width: 420px; display: grid; gap: 0.6rem; padding-top: 1.2rem; border-top: 1px dashed var(--line); }
    .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    @media (max-width: 860px) { .login { grid-template-columns: 1fr; } .hero { min-height: 200px; padding: 1.5rem; } .hero-text ul { display: none; } .hero-text h1 { font-size: 1.8rem; } }
    @media (prefers-reduced-motion: reduce) { .node { animation: none; } }
  `],
})
export class Login {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18n);

  protected email = '';
  protected password = '';
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly showDemo = SHOW_DEMO_ACCOUNTS;
  protected readonly demo = DEMO_ACCOUNTS;
  protected readonly demoPassword = DEMO_PASSWORD;
  protected readonly nodes = [[80, 120], [220, 210], [360, 130], [520, 240], [430, 380], [270, 340], [150, 470], [300, 560], [60, 590], [420, 650], [560, 120], [380, 40]];

  constructor() {
    if (this.auth.isSignedIn()) void this.router.navigateByUrl(this.auth.homeUrl());
  }

  protected signInAs(email: string): void {
    this.email = email;
    this.password = DEMO_PASSWORD;
    this.submit();
  }

  protected submit(): void {
    if (!this.email || !this.password) return;
    this.busy.set(true);
    this.error.set('');
    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => { this.busy.set(false); void this.router.navigateByUrl(this.auth.homeUrl()); },
      error: (e) => { this.busy.set(false); this.error.set(errorMessage(e, this.i18n.t('login.failed'))); },
    });
  }
}
