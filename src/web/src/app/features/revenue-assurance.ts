import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { closedMonths } from '../core/dates';
import { Fmt } from '../core/format.service';
import { RevenueAssurance } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { Kpi } from '../shared/ui';

@Component({
  selector: 'app-revenue-assurance',
  imports: [FormsModule, RouterLink, TPipe, Icon, Kpi],
  template: `
    <div class="page-head">
      <div><h1>{{ 'ra.title' | t }}</h1><p>{{ 'ra.subtitle' | t }}</p></div>
      <div class="row">
        <label class="field" style="min-width: 160px"><span>{{ 'inv.period' | t }}</span>
          <select name="period" [(ngModel)]="period"><option value="">{{ 'ra.latest' | t }}</option>
            @for (m of months; track m) { <option [value]="m">{{ fmt.month(m) }}</option> }</select></label>
        <button class="btn btn-primary" type="button" style="align-self: flex-end" (click)="scan()" [disabled]="res.loading()"><app-icon name="shield" /> {{ 'ra.scan' | t }}</button>
      </div>
    </div>

    <div class="alert info" style="margin-bottom: 1rem">{{ 'ra.how' | t }}</div>
    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }
    @if (res.loading()) { <p class="muted">{{ 'ra.scanning' | t }}</p> }

    @if (d(); as d) {
      <div class="grid cols-4" style="margin-bottom: 1.2rem">
        <app-kpi [label]="'ra.recoverable' | t" [value]="fmt.money(d.totalRecoverable)" [hint]="fmt.month(d.periodStart)" tone="bad" />
        @for (s of d.summary; track s.findingType) {
          <app-kpi [label]="'ra.type.' + s.findingType | t" [value]="fmt.money(s.amount)" [hint]="fmt.num(s.count) + ' ' + ('ra.findings' | t)" tone="warn" />
        }
      </div>

      @if (d.summary.length === 0) { <div class="alert ok">{{ 'ra.clean' | t }}</div> }

      <div class="card flush">
        <div class="card-head" style="padding: 1rem 1.25rem 0"><h2>{{ 'ra.topFindings' | t }}</h2></div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr><th>{{ 'ra.finding' | t }}</th><th>{{ 'inv.customer' | t }}</th><th class="num">{{ 'ra.expected' | t }}</th><th class="num">{{ 'ra.billed' | t }}</th><th class="num">{{ 'ra.difference' | t }}</th><th>{{ 'ra.detail' | t }}</th></tr></thead>
            <tbody>
              @for (f of d.findings; track $index) {
                <tr>
                  <td><span class="badge warn">{{ 'ra.type.' + f.findingType | t }}</span></td>
                  <td><a [routerLink]="['/customers', f.customerId]" class="mono">#{{ f.customerId }}</a> <span class="muted small">/ {{ f.subscriptionId }}</span></td>
                  <td class="num">{{ fmt.money(f.expectedAmount) }}</td>
                  <td class="num">{{ fmt.money(f.billedAmount) }}</td>
                  <td class="num"><strong style="color: var(--bad)">{{ fmt.money(f.difference) }}</strong></td>
                  <td class="small muted">{{ 'ra.detail.' + f.findingType | t }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    }
  `,
})
export class RevenueAssurancePage {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);
  protected readonly res = new Resource<RevenueAssurance>();
  protected readonly d = this.res.value;
  protected readonly months = closedMonths(3);
  protected period = '';

  constructor() {
    this.scan();
  }

  protected scan(): void {
    this.res.load(this.api.revenueAssurance(this.period || null, 100));
  }
}
