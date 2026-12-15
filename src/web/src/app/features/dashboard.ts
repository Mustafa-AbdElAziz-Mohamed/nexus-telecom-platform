import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { ExecutiveDashboard } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { BarChart, ChartPoint, Kpi, Meter } from '../shared/ui';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, TPipe, Icon, Kpi, BarChart, Meter],
  template: `
    <div class="page-head">
      <div><h1>{{ 'dash.title' | t }}</h1><p>{{ 'dash.subtitle' | t }}</p></div>
      <button class="btn" type="button" (click)="load()" [disabled]="res.loading()"><app-icon name="refresh" /> {{ 'common.refresh' | t }}</button>
    </div>

    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }
    @if (res.loading() && !d()) { <p class="muted">{{ 'common.loading' | t }}</p> }

    @if (d(); as d) {
      <div class="grid cols-4" style="margin-bottom: 1.4rem">
        <app-kpi [label]="'dash.customers' | t" [value]="fmt.num(d.totalCustomers)" [hint]="('dash.activeSubs' | t) + ': ' + fmt.num(d.activeSubscriptions)" />
        <app-kpi [label]="'dash.openTickets' | t" [value]="fmt.num(d.openTickets)" [tone]="d.openTickets > 5000 ? 'warn' : ''" />
        <app-kpi [label]="'dash.sitesAtRisk' | t" [value]="fmt.num(d.noc.sitesDegraded + d.noc.sitesOffline)" [hint]="('dash.linesDown' | t) + ': ' + fmt.num(d.noc.fiberLinesDown)" [tone]="d.noc.sitesOffline > 0 ? 'bad' : 'warn'" />
        <app-kpi [label]="'dash.dcMrr' | t" [value]="fmt.moneyShort(d.enterprise.monthlyRecurringRevenue)" [hint]="('dash.pendingOrders' | t) + ': ' + fmt.num(d.enterprise.pendingOrders)" />
      </div>

      <section class="lever">
        <div class="lever-head"><h2>{{ 'dash.lever.revenue' | t }}</h2><a routerLink="/billing">{{ 'dash.open' | t }} &rarr;</a></div>
        <div class="grid cols-main">
          <div class="card">
            <div class="card-head"><h2>{{ 'dash.revenueTrend' | t }}</h2></div>
            <app-bar-chart [points]="revenuePoints()" [aLabel]="'dash.billed' | t" [bLabel]="'dash.collected' | t" [ariaLabel]="'dash.revenueTrend' | t" />
          </div>
          <div class="grid" style="align-content: start">
            <app-kpi [label]="'dash.billedLatest' | t" [value]="fmt.moneyShort(d.billing.billedLatest)" [hint]="fmt.month(d.billing.latestPeriod)" />
            <app-kpi [label]="'dash.collectionRate' | t" [value]="fmt.pct(d.billing.collectionRate)" [tone]="d.billing.collectionRate >= 0.8 ? 'ok' : 'warn'" />
            <app-kpi [label]="'dash.overdue' | t" [value]="fmt.moneyShort(d.billing.overdueAmount)" [hint]="fmt.num(d.billing.overdueInvoices) + ' ' + ('dash.invoices' | t)" tone="bad" />
          </div>
        </div>
      </section>

      <section class="lever">
        <div class="lever-head"><h2>{{ 'dash.lever.cost' | t }}</h2><a routerLink="/noc">{{ 'dash.open' | t }} &rarr;</a></div>
        <div class="grid cols-main">
          <div class="card">
            <div class="card-head"><h2>{{ 'noc.trend' | t }}</h2></div>
            <app-bar-chart [points]="trendPoints()" [aLabel]="'noc.opened' | t" [bLabel]="'noc.resolved' | t" [ariaLabel]="'noc.trend' | t" />
          </div>
          <div class="grid" style="align-content: start">
            <app-kpi [label]="'noc.active' | t" [value]="fmt.num(d.noc.activeIncidents)" [hint]="('noc.critical' | t) + ': ' + fmt.num(d.noc.critical)" [tone]="d.noc.critical > 0 ? 'warn' : 'ok'" />
            <app-kpi [label]="'noc.breached' | t" [value]="fmt.num(d.noc.breached)" [hint]="('noc.atRisk' | t) + ': ' + fmt.num(d.noc.atRisk)" [tone]="d.noc.breached > 0 ? 'bad' : 'ok'" />
            <app-kpi [label]="'noc.slaCompliance' | t" [value]="fmt.pct(d.noc.slaCompliance30d)" [hint]="('noc.mttr' | t) + ': ' + fmt.duration(d.noc.mttrMinutes)" [tone]="d.noc.slaCompliance30d >= 0.9 ? 'ok' : 'warn'" />
          </div>
        </div>
      </section>

      <section class="lever">
        <div class="lever-head"><h2>{{ 'dash.lever.experience' | t }}</h2><a routerLink="/enterprise">{{ 'dash.open' | t }} &rarr;</a></div>
        <div class="card">
          <div class="card-head"><h2>{{ 'ent.capacityTitle' | t }}</h2></div>
          <div class="grid cols-5">
            @for (f of d.enterprise.facilities; track f.facilityId) {
              <div>
                <div class="small row between"><strong>{{ f.code }}</strong><span class="muted">{{ fmt.pct(util(f.rackUtilization, f.powerUtilization), 0) }}</span></div>
                <app-meter [value]="util(f.rackUtilization, f.powerUtilization)" [tone]="f.health === 'Critical' ? 'bad' : f.health === 'Warning' ? 'warn' : 'ok'" />
                <div class="small muted" style="margin-top: .2rem">{{ f.name }}</div>
              </div>
            }
          </div>
        </div>
      </section>
    }
  `,
  styles: [`
    .lever { margin-bottom: 1.6rem; }
    .lever-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.7rem; padding-inline-start: 0.7rem; border-inline-start: 4px solid var(--accent); }
    .lever-head h2 { font-size: 1.1rem; }
  `],
})
export class Dashboard {
  private readonly api = inject(Api);
  private readonly i18n = inject(I18n);
  protected readonly fmt = inject(Fmt);
  protected readonly res = new Resource<ExecutiveDashboard>();
  protected readonly d = this.res.value;

  protected readonly revenuePoints = computed<ChartPoint[]>(() =>
    (this.d()?.billing.trend ?? []).map((p) => ({ label: this.fmt.monthShort(p.periodStart), a: p.billed, b: p.collected })));

  protected readonly trendPoints = computed<ChartPoint[]>(() =>
    (this.d()?.noc.trend ?? []).map((p, i) => ({ label: i % 2 === 0 ? this.fmt.dayShort(p.day) : '', a: p.opened, b: p.resolved })));

  constructor() {
    this.load();
  }

  protected load(): void {
    this.res.load(this.api.executive());
  }

  protected util(rack: number, power: number): number {
    return Math.max(rack, power);
  }
}
