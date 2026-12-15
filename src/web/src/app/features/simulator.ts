import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { Lookups } from '../core/lookups.service';
import { RatingSimulation } from '../core/models';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-simulator',
  imports: [FormsModule, TPipe, Icon],
  template: `
    <div class="page-head"><div><h1>{{ 'sim.title' | t }}</h1><p>{{ 'sim.subtitle' | t }}</p></div></div>

    <div class="grid cols-2">
      <div class="card">
        <h2>{{ 'sim.input' | t }}</h2>
        <div class="stack">
          <label class="field"><span>{{ 'cust.plan' | t }}</span>
            <select name="plan" [(ngModel)]="planId" (ngModelChange)="clear()">
              @for (p of lookups.plans(); track p.planId) { <option [ngValue]="p.planId">{{ i18n.name(p) }} ({{ 'pay.' + p.paymentType | t }})</option> }
            </select></label>
          @if (plan(); as p) {
            <p class="small muted">{{ 'sim.planInfo' | t: { fee: fmt.money(p.monthlyFee), quota: fmt.data(p.quotaMb), minutes: fmt.num(p.includedMinutes) } }}</p>
          }
          <div class="form-grid">
            <label class="field"><span>{{ 'sim.dataGb' | t }}</span><input type="number" min="0" step="1" name="gb" [(ngModel)]="dataGb" /></label>
            <label class="field"><span>{{ 'sim.minutes' | t }}</span><input type="number" min="0" step="10" name="min" [(ngModel)]="minutes" /></label>
          </div>
          @if (error()) { <div class="alert bad">{{ error() }}</div> }
          <button class="btn btn-primary" type="button" (click)="calculate()" [disabled]="busy() || !planId"><app-icon name="calc" /> {{ 'sim.calculate' | t }}</button>
        </div>
      </div>

      <div class="card">
        <h2>{{ 'sim.result' | t }}</h2>
        @if (result(); as r) {
          <table class="data">
            <tbody>
              <tr><td>{{ 'line.MonthlyFee' | t }}</td><td class="num">{{ fmt.money(r.monthlyFee) }}</td></tr>
              <tr><td>{{ 'line.DataOverage' | t }} <span class="muted small">({{ fmt.data(r.dataOverageMb) }})</span></td><td class="num">{{ fmt.money(r.dataOverageAmount) }}</td></tr>
              <tr><td>{{ 'line.VoiceOverage' | t }} <span class="muted small">({{ fmt.num(r.voiceOverageMinutes) }} {{ 'unit.min' | t }})</span></td><td class="num">{{ fmt.money(r.voiceOverageAmount) }}</td></tr>
              <tr><td class="muted">{{ 'inv.subtotal' | t }}</td><td class="num">{{ fmt.money(r.subtotal) }}</td></tr>
              <tr><td class="muted">{{ 'inv.vat' | t }}</td><td class="num">{{ fmt.money(r.vat) }}</td></tr>
              <tr><td><strong>{{ 'inv.total' | t }}</strong></td><td class="num"><strong style="font-size: 1.2rem">{{ fmt.money(r.total) }}</strong></td></tr>
            </tbody>
          </table>
          @if (r.paymentType === 'Prepaid') { <p class="small muted" style="margin-top: .8rem">{{ 'sim.prepaidNote' | t }}</p> }
        } @else {
          <p class="empty">{{ 'sim.empty' | t }}</p>
        }
      </div>
    </div>
  `,
})
export class Simulator {
  private readonly api = inject(Api);
  protected readonly lookups = inject(Lookups);
  protected readonly i18n = inject(I18n);
  protected readonly fmt = inject(Fmt);

  protected readonly result = signal<RatingSimulation | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected planId: number | null = null;
  protected dataGb = 150;
  protected minutes = 120;

  protected readonly plan = computed(() => this.lookups.plans().find((p) => p.planId === this.planId) ?? null);

  constructor() {
    this.lookups.ensure();
    queueMicrotask(() => this.pickDefaultPlan());
  }

  private pickDefaultPlan(): void {
    const plans = this.lookups.plans();
    if (plans.length > 0) { this.planId = (plans.find((p) => p.code === 'FTTH-200') ?? plans[0]).planId; return; }
    setTimeout(() => this.pickDefaultPlan(), 300);
  }

  protected clear(): void { this.result.set(null); }

  protected calculate(): void {
    if (!this.planId) return;
    this.busy.set(true);
    this.error.set('');
    this.api.simulate(this.planId, Math.max(0, this.dataGb) * 1000, Math.max(0, this.minutes)).subscribe({
      next: (r) => { this.busy.set(false); this.result.set(r); },
      error: (e) => { this.busy.set(false); this.error.set(errorMessage(e)); },
    });
  }
}
