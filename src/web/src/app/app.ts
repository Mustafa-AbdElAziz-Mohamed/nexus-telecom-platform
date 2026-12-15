import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Api } from './core/api.service';
import { I18n } from './core/i18n.service';
import { SystemStatus } from './core/models';
import { TPipe } from './core/t.pipe';

/** Root component. Shows a "preparing the database" screen until the API reports it is ready. */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, TPipe],
  template: `
    @if (blocking()) {
      <div class="gate" role="status" aria-live="polite">
        <div class="gate-card">
          @if (status()?.state === 'failed') {
            <h1>{{ 'gate.failedTitle' | t }}</h1>
            <p class="muted">{{ status()?.detail }}</p>
          } @else if (unreachable()) {
            <div class="spinner"></div>
            <h1>{{ 'gate.unreachableTitle' | t }}</h1>
            <p class="muted">{{ 'gate.unreachableText' | t }}</p>
          } @else {
            <div class="spinner"></div>
            <h1>{{ (status()?.state === 'seeding' ? 'gate.seedingTitle' : 'gate.initTitle') | t }}</h1>
            <p class="muted">{{ (status()?.state === 'seeding' ? 'gate.seedingText' : 'gate.initText') | t }}</p>
            @if (status()?.detail) { <p class="small mono">{{ status()?.detail }}</p> }
          }
          <button class="btn btn-sm" type="button" (click)="i18n.toggle()">{{ i18n.lang() === 'ar' ? 'English' : 'العربية' }}</button>
        </div>
      </div>
    } @else {
      <router-outlet />
    }
  `,
  styles: [`
    .gate { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem; background: var(--ink); }
    .gate-card { background: #fff; border-radius: 16px; padding: 2.2rem 2.4rem; width: min(520px, 100%); text-align: center; display: flex; flex-direction: column; gap: 0.8rem; align-items: center; }
    .gate-card h1 { font-size: 1.3rem; }
    .spinner { width: 38px; height: 38px; border-radius: 50%; border: 4px solid var(--line); border-top-color: var(--accent); animation: spin 0.9s linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
  `],
})
export class App implements OnInit, OnDestroy {
  private readonly api = inject(Api);
  protected readonly i18n = inject(I18n);

  protected readonly status = signal<SystemStatus | null>(null);
  protected readonly unreachable = signal(false);
  protected readonly blocking = computed(() => this.status()?.state !== 'ready');

  private timer: ReturnType<typeof setInterval> | undefined;

  ngOnInit(): void {
    this.check();
    this.timer = setInterval(() => { if (this.blocking()) this.check(); }, 3000);
  }

  ngOnDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  private check(): void {
    this.api.systemStatus().subscribe({
      next: (s) => { this.unreachable.set(false); this.status.set(s); },
      error: () => this.unreachable.set(true),
    });
  }
}
