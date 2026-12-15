import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { NocDashboard } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { BarChart, ChartPoint, Kpi, Meter } from '../shared/ui';

@Component({
  selector: 'app-noc-overview',
  imports: [RouterLink, TPipe, Icon, Kpi, BarChart, Meter],
  template: `
    <div class="page-head">
      <div><h1>{{ 'noc.title' | t }}</h1><p>{{ 'noc.subtitle' | t }}</p></div>
      <div class="row">
        <button class="btn" type="button" (click)="load()" [disabled]="res.loading()"><app-icon name="refresh" /> {{ 'common.refresh' | t }}</button>
        <a class="btn btn-primary" routerLink="/noc/incidents">{{ 'nav.incidents' | t }} &rarr;</a>
      </div>
    </div>

    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }
    @if (res.loading() && !d()) { <p class="muted">{{ 'common.loading' | t }}</p> }

    @if (d(); as d) {
      <div class="grid cols-4" style="margin-bottom: 1.2rem">
        <app-kpi [label]="'noc.active' | t" [value]="fmt.num(d.activeIncidents)" [hint]="('noc.critical' | t) + ': ' + fmt.num(d.critical)" [tone]="d.critical > 0 ? 'warn' : 'ok'" />
        <app-kpi [label]="'noc.breached' | t" [value]="fmt.num(d.breached)" [hint]="('noc.atRisk' | t) + ': ' + fmt.num(d.atRisk)" [tone]="d.breached > 0 ? 'bad' : 'ok'" />
        <app-kpi [label]="'noc.slaCompliance' | t" [value]="fmt.pct(d.slaCompliance30d)" [hint]="'noc.last30' | t" [tone]="d.slaCompliance30d >= 0.9 ? 'ok' : 'warn'" />
        <app-kpi [label]="'noc.mttr' | t" [value]="fmt.duration(d.mttrMinutes)" [hint]="'noc.last30' | t" />
      </div>
      <div class="grid cols-3" style="margin-bottom: 1.2rem">
        <app-kpi [label]="'noc.sitesDegraded' | t" [value]="fmt.num(d.sitesDegraded)" [tone]="d.sitesDegraded > 0 ? 'warn' : 'ok'" />
        <app-kpi [label]="'noc.sitesOffline' | t" [value]="fmt.num(d.sitesOffline)" [tone]="d.sitesOffline > 0 ? 'bad' : 'ok'" />
        <app-kpi [label]="'noc.linesDown' | t" [value]="fmt.num(d.fiberLinesDown)" [tone]="d.fiberLinesDown > 0 ? 'bad' : 'ok'" />
      </div>

      <div class="grid cols-main" style="margin-bottom: 1.2rem">
        <div class="card">
          <div class="card-head"><h2>{{ 'noc.trend' | t }}</h2></div>
          <app-bar-chart [points]="trend()" [aLabel]="'noc.opened' | t" [bLabel]="'noc.resolved' | t" [ariaLabel]="'noc.trend' | t" />
        </div>
        <div class="card">
          <div class="card-head"><h2>{{ 'noc.bySeverity' | t }}</h2></div>
          <div class="stack" style="gap: .8rem">
            @for (s of d.bySeverity; track s.severity) {
              <div>
                <div class="small row between"><span>{{ 'sev.' + s.severity | t }}</span><strong>{{ fmt.num(s.active) }}</strong></div>
                <app-meter [value]="s.active / maxSeverity()" [tone]="s.severity === 1 ? 'bad' : s.severity === 2 ? 'warn' : ''" />
              </div>
            }
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h2>{{ 'noc.byGovernorate' | t }}</h2><span class="muted small">{{ 'noc.activeAnd30' | t }}</span></div>
        <div class="grid cols-2" style="gap: .9rem 2rem">
          @for (g of d.byGovernorate.slice(0, 10); track g.governorateId) {
            <div>
              <div class="small row between"><span>{{ i18n.lang() === 'ar' ? g.nameAr : g.nameEn }}</span><span><strong>{{ fmt.num(g.active) }}</strong> <span class="muted">/ {{ fmt.num(g.last30Days) }}</span></span></div>
              <app-meter [value]="g.last30Days / maxGov()" [tone]="g.active > 0 ? 'warn' : ''" />
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class NocOverview {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);
  protected readonly i18n = inject(I18n);
  protected readonly res = new Resource<NocDashboard>();
  protected readonly d = this.res.value;

  protected readonly trend = computed<ChartPoint[]>(() =>
    (this.d()?.trend ?? []).map((p, i) => ({ label: i % 2 === 0 ? this.fmt.dayShort(p.day) : '', a: p.opened, b: p.resolved })));
  protected readonly maxSeverity = computed(() => Math.max(1, ...(this.d()?.bySeverity ?? []).map((s) => s.active)));
  protected readonly maxGov = computed(() => Math.max(1, ...(this.d()?.byGovernorate ?? []).map((g) => g.last30Days)));

  constructor() { this.load(); }
  protected load(): void { this.res.load(this.api.nocDashboard()); }
}
