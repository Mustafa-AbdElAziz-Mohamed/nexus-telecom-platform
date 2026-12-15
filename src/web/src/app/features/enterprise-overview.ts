import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { Fmt } from '../core/format.service';
import { EnterpriseDashboard } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { Badge, Kpi, Meter } from '../shared/ui';

@Component({
  selector: 'app-enterprise-overview',
  imports: [RouterLink, TPipe, Icon, Kpi, Meter, Badge],
  template: `
    <div class="page-head">
      <div><h1>{{ 'ent.title' | t }}</h1><p>{{ 'ent.subtitle' | t }}</p></div>
      <div class="row">
        <button class="btn" type="button" (click)="load()" [disabled]="res.loading()"><app-icon name="refresh" /> {{ 'common.refresh' | t }}</button>
        <a class="btn btn-primary" routerLink="/enterprise/orders">{{ 'nav.orders' | t }} &rarr;</a>
      </div>
    </div>

    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }
    @if (res.loading() && !d()) { <p class="muted">{{ 'common.loading' | t }}</p> }

    @if (d(); as d) {
      <div class="grid cols-4" style="margin-bottom: 1.2rem">
        <app-kpi [label]="'ent.mrr' | t" [value]="fmt.moneyShort(d.monthlyRecurringRevenue)" />
        <app-kpi [label]="'ent.accounts' | t" [value]="fmt.num(d.accounts)" />
        <app-kpi [label]="'ent.pending' | t" [value]="fmt.num(d.pendingOrders)" [tone]="d.pendingOrders > 0 ? 'warn' : ''" />
        <app-kpi [label]="'ent.expiring' | t" [value]="fmt.num(d.contractsExpiring90Days)" [hint]="'ent.next90' | t" />
      </div>

      <div class="card" style="margin-bottom: 1.2rem">
        <div class="card-head"><h2>{{ 'ent.capacityTitle' | t }}</h2></div>
        <div class="grid cols-3">
          @for (f of d.facilities; track f.facilityId) {
            <div class="card" [style.borderColor]="f.health === 'Critical' ? 'var(--bad)' : f.health === 'Warning' ? 'var(--accent)' : 'var(--line)'">
              <div class="row between"><div><strong>{{ f.name }}</strong><div class="small muted">{{ f.code }} &middot; {{ f.tier }}</div></div><app-badge [value]="f.health" /></div>
              <div class="small row between" style="margin-top: .9rem"><span>{{ 'ent.racks' | t }}</span><span>{{ fmt.num(f.usedRacks, 1) }} / {{ fmt.num(f.totalRacks) }} ({{ fmt.pct(f.rackUtilization, 0) }})</span></div>
              <app-meter [value]="f.rackUtilization" [tone]="tone(f.rackUtilization)" />
              <div class="small row between" style="margin-top: .6rem"><span>{{ 'ent.power' | t }}</span><span>{{ fmt.num(f.usedPowerKw, 0) }} / {{ fmt.num(f.totalPowerKw, 0) }} kW ({{ fmt.pct(f.powerUtilization, 0) }})</span></div>
              <app-meter [value]="f.powerUtilization" [tone]="tone(f.powerUtilization)" />
            </div>
          }
        </div>
      </div>

      <div class="card">
        <div class="card-head"><h2>{{ 'ent.byCategory' | t }}</h2></div>
        <div class="stack" style="gap: .8rem">
          @for (c of d.revenueByCategory; track c.category) {
            <div>
              <div class="small row between"><span>{{ 'ent.cat.' + c.category | t }}</span><strong>{{ fmt.money(c.amount) }}</strong></div>
              <app-meter [value]="c.amount / maxCategory()" />
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class EnterpriseOverview {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);
  protected readonly res = new Resource<EnterpriseDashboard>();
  protected readonly d = this.res.value;
  protected readonly maxCategory = computed(() => Math.max(1, ...(this.d()?.revenueByCategory ?? []).map((c) => c.amount)));

  constructor() { this.load(); }
  protected load(): void { this.res.load(this.api.enterpriseDashboard()); }
  protected tone(ratio: number): '' | 'ok' | 'warn' | 'bad' { return ratio >= 0.9 ? 'bad' : ratio >= 0.8 ? 'warn' : 'ok'; }
}
