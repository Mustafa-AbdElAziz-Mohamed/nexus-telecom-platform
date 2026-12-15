import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { closedMonths } from '../core/dates';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { BillingDashboard, BillingRun } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { BarChart, ChartPoint, Kpi, Meter } from '../shared/ui';

@Component({
  selector: 'app-billing-overview',
  imports: [FormsModule, TPipe, Icon, Kpi, BarChart, Meter],
  template: `
    <div class="page-head">
      <div><h1>{{ 'bill.title' | t }}</h1><p>{{ 'bill.subtitle' | t }}</p></div>
      <button class="btn btn-accent" type="button" (click)="openRun()"><app-icon name="play" /> {{ 'bill.runCycle' | t }}</button>
    </div>

    @if (notice()) { <div class="alert ok" style="margin-bottom: 1rem">{{ notice() }}</div> }
    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }
    @if (res.loading() && !d()) { <p class="muted">{{ 'common.loading' | t }}</p> }

    @if (d(); as d) {
      <div class="grid cols-5" style="margin-bottom: 1.2rem">
        <app-kpi [label]="'bill.billed' | t" [value]="fmt.moneyShort(d.billedLatest)" [hint]="fmt.month(d.latestPeriod)" />
        <app-kpi [label]="'bill.collected' | t" [value]="fmt.moneyShort(d.collectedLatest)" [hint]="fmt.pct(d.collectionRate) + ' ' + ('bill.ofBilled' | t)" [tone]="d.collectionRate >= 0.8 ? 'ok' : 'warn'" />
        <app-kpi [label]="'bill.overdue' | t" [value]="fmt.moneyShort(d.overdueAmount)" [hint]="fmt.num(d.overdueInvoices) + ' ' + ('dash.invoices' | t)" tone="bad" />
        <app-kpi [label]="'bill.arpu' | t" [value]="fmt.money(d.arpu)" [hint]="'bill.arpuHint' | t" />
        <app-kpi [label]="'bill.invoicesIssued' | t" [value]="fmt.num(d.invoices)" [hint]="fmt.month(d.latestPeriod)" />
      </div>

      <div class="grid cols-main" style="margin-bottom: 1.2rem">
        <div class="card">
          <div class="card-head"><h2>{{ 'dash.revenueTrend' | t }}</h2></div>
          <app-bar-chart [points]="points()" [aLabel]="'dash.billed' | t" [bLabel]="'dash.collected' | t" [ariaLabel]="'dash.revenueTrend' | t" />
        </div>
        <div class="card">
          <div class="card-head"><h2>{{ 'bill.planMix' | t }}</h2></div>
          <div class="stack" style="gap: .7rem">
            @for (m of d.planMix.slice(0, 8); track m.planCode) {
              <div>
                <div class="small row between"><span>{{ i18n.lang() === 'ar' ? m.nameAr : m.nameEn }}</span><strong>{{ fmt.num(m.subscriptions) }}</strong></div>
                <app-meter [value]="m.subscriptions / maxMix()" />
              </div>
            }
          </div>
        </div>
      </div>
    }

    <div class="card flush">
      <div class="card-head" style="padding: 1rem 1.25rem 0"><h2>{{ 'bill.cycles' | t }}</h2></div>
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>{{ 'inv.period' | t }}</th><th class="num">{{ 'bill.invoicesIssued' | t }}</th><th class="num">{{ 'inv.total' | t }}</th><th>{{ 'bill.runBy' | t }}</th><th>{{ 'bill.runAt' | t }}</th></tr></thead>
          <tbody>
            @for (r of runs(); track r.runId) {
              <tr><td>{{ fmt.month(r.periodStart) }}</td><td class="num">{{ fmt.num(r.invoicesCreated) }}</td><td class="num">{{ fmt.money(r.totalAmount) }}</td><td>{{ r.runBy }}</td><td>{{ fmt.dateTime(r.startedAt) }}</td></tr>
            }
          </tbody>
        </table>
      </div>
      @if (runs().length === 0) { <p class="empty">{{ 'common.noResults' | t }}</p> }
    </div>

    @if (runOpen()) {
      <div class="backdrop" (click)="runOpen.set(false)">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head"><h2>{{ 'bill.runCycle' | t }}</h2>
            <button class="btn btn-ghost btn-sm" type="button" (click)="runOpen.set(false)" [attr.aria-label]="'common.close' | t"><app-icon name="x" /></button></div>
          <div class="modal-body stack">
            <p class="muted">{{ 'bill.runExplain' | t }}</p>
            <label class="field"><span>{{ 'inv.period' | t }}</span>
              <select name="period" [(ngModel)]="period">@for (m of months; track m) { <option [value]="m">{{ fmt.month(m) }}</option> }</select></label>
            @if (runError()) { <div class="alert bad">{{ runError() }}</div> }
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="runOpen.set(false)">{{ 'common.cancel' | t }}</button>
            <button class="btn btn-primary" type="button" (click)="run()" [disabled]="running()">{{ (running() ? 'bill.running' : 'bill.runNow') | t }}</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class BillingOverview {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);
  protected readonly i18n = inject(I18n);

  protected readonly res = new Resource<BillingDashboard>();
  protected readonly d = this.res.value;
  protected readonly runs = signal<BillingRun[]>([]);
  protected readonly runOpen = signal(false);
  protected readonly running = signal(false);
  protected readonly runError = signal('');
  protected readonly notice = signal('');
  protected readonly months = closedMonths(6);
  protected period = this.months[0];

  protected readonly points = computed<ChartPoint[]>(() =>
    (this.d()?.trend ?? []).map((p) => ({ label: this.fmt.monthShort(p.periodStart), a: p.billed, b: p.collected })));
  protected readonly maxMix = computed(() => Math.max(1, ...(this.d()?.planMix ?? []).map((m) => m.subscriptions)));

  constructor() {
    this.reload();
  }

  private reload(): void {
    this.res.load(this.api.billingDashboard());
    this.api.cycles().subscribe((r) => this.runs.set(r));
  }

  protected openRun(): void {
    this.runError.set('');
    this.runOpen.set(true);
  }

  protected run(): void {
    this.running.set(true);
    this.runError.set('');
    this.api.runCycle(this.period).subscribe({
      next: (r) => {
        this.running.set(false);
        this.runOpen.set(false);
        this.notice.set(this.i18n.t('bill.runDone', { count: this.fmt.num(r.invoicesCreated), total: this.fmt.money(r.totalAmount) }));
        this.reload();
      },
      error: (e) => { this.running.set(false); this.runError.set(errorMessage(e)); },
    });
  }
}
