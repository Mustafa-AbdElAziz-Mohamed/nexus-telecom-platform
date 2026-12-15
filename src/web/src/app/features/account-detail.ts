import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { AccountDetail } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { OrderModal } from '../shared/order-modal';
import { Badge, Kpi } from '../shared/ui';

@Component({
  selector: 'app-account-detail',
  imports: [RouterLink, TPipe, Icon, Badge, Kpi, OrderModal],
  template: `
    <a routerLink="/enterprise/accounts" class="small">&larr; {{ 'nav.accounts' | t }}</a>
    @if (res.error()) { <div class="alert bad" style="margin-top: 1rem">{{ res.error() }}</div> }
    @if (res.loading() && !a()) { <p class="muted">{{ 'common.loading' | t }}</p> }

    @if (a(); as a) {
      <div class="page-head" style="margin-top: .6rem">
        <div><h1 dir="auto">{{ a.companyName }}</h1><p>{{ 'ind.' + a.industry | t }} &middot; {{ a.accountManager }}</p></div>
        <button class="btn btn-primary" type="button" (click)="ordering.set(true)"><app-icon name="plus" /> {{ 'ord.new' | t }}</button>
      </div>

      <div class="grid cols-3" style="margin-bottom: 1.2rem">
        <app-kpi [label]="'acc.mrr' | t" [value]="fmt.money(a.monthlyRecurring)" />
        <app-kpi [label]="'acc.contractStart' | t" [value]="fmt.date(a.contractStart)" />
        <app-kpi [label]="'acc.contractEnd' | t" [value]="fmt.date(a.contractEnd)" />
      </div>

      @if (error()) { <div class="alert bad" style="margin-bottom: 1rem">{{ error() }}</div> }

      <div class="card flush">
        <div class="card-head" style="padding: 1rem 1.25rem 0"><h2>{{ 'acc.orders' | t }}</h2></div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr><th>#</th><th>{{ 'ord.service' | t }}</th><th>{{ 'ord.facility' | t }}</th><th class="num">{{ 'ord.quantity' | t }}</th><th class="num">{{ 'ord.monthly' | t }}</th><th>{{ 'common.status' | t }}</th><th></th></tr></thead>
            <tbody>
              @for (o of a.orders; track o.orderId) {
                <tr>
                  <td class="mono">{{ o.orderId }}</td>
                  <td>{{ i18n.lang() === 'ar' ? o.serviceNameAr : o.serviceNameEn }}</td>
                  <td>{{ o.facilityName }}</td>
                  <td class="num">{{ fmt.num(o.quantity) }}</td>
                  <td class="num">{{ fmt.money(o.monthlyCharge) }}</td>
                  <td><app-badge [value]="o.status" /></td>
                  <td class="num">
                    @if (o.status === 'Requested') { <button class="btn btn-sm btn-primary" type="button" (click)="provision(o.orderId)">{{ 'ord.provision' | t }}</button> }
                    @if (o.status !== 'Cancelled') { <button class="btn btn-sm btn-danger" type="button" (click)="cancel(o.orderId)">{{ 'common.cancel' | t }}</button> }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (a.orders.length === 0) { <p class="empty">{{ 'common.noResults' | t }}</p> }
      </div>

      @if (ordering()) { <app-order-modal [accountId]="a.accountId" (closed)="ordering.set(false)" (created)="reload()" /> }
    }
  `,
})
export class AccountDetailPage {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);
  protected readonly i18n = inject(I18n);

  readonly id = input.required<string>();
  protected readonly res = new Resource<AccountDetail>();
  protected readonly a = this.res.value;
  protected readonly ordering = signal(false);
  protected readonly error = signal('');

  constructor() { queueMicrotask(() => this.reload()); }

  protected reload(): void { this.res.load(this.api.account(Number(this.id()))); }

  protected provision(orderId: number): void {
    this.error.set('');
    this.api.provisionOrder(orderId).subscribe({ next: () => this.reload(), error: (e) => this.error.set(errorMessage(e)) });
  }

  protected cancel(orderId: number): void {
    this.error.set('');
    this.api.cancelOrder(orderId).subscribe({ next: () => this.reload(), error: (e) => this.error.set(errorMessage(e)) });
  }
}
