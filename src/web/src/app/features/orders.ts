import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { Facility, Order, Paged } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { OrderModal } from '../shared/order-modal';
import { Badge, Pager } from '../shared/ui';

@Component({
  selector: 'app-orders',
  imports: [FormsModule, RouterLink, TPipe, Icon, Badge, Pager, OrderModal],
  template: `
    <div class="page-head">
      <div><h1>{{ 'nav.orders' | t }}</h1><p>{{ 'ord.subtitle' | t }}</p></div>
      <button class="btn btn-primary" type="button" (click)="ordering.set(true)"><app-icon name="plus" /> {{ 'ord.new' | t }}</button>
    </div>

    <div class="toolbar">
      <label class="field"><span>{{ 'common.status' | t }}</span>
        <select name="status" [(ngModel)]="status" (ngModelChange)="search()">
          <option value="">{{ 'common.all' | t }}</option>
          @for (s of statuses; track s) { <option [value]="s">{{ 'v.' + s | t }}</option> }</select></label>
      <label class="field"><span>{{ 'ord.facility' | t }}</span>
        <select name="facility" [(ngModel)]="facilityId" (ngModelChange)="search()">
          <option [ngValue]="null">{{ 'common.all' | t }}</option>
          @for (f of facilities(); track f.facilityId) { <option [ngValue]="f.facilityId">{{ f.name }}</option> }</select></label>
    </div>

    @if (error()) { <div class="alert bad" style="margin-bottom: 1rem">{{ error() }}</div> }
    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }

    <div class="card flush">
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>#</th><th>{{ 'acc.company' | t }}</th><th>{{ 'ord.service' | t }}</th><th>{{ 'ord.facility' | t }}</th><th class="num">{{ 'ord.quantity' | t }}</th><th class="num">{{ 'ord.monthly' | t }}</th><th>{{ 'common.status' | t }}</th><th></th></tr></thead>
          <tbody>
            @for (o of data()?.items ?? []; track o.orderId) {
              <tr>
                <td class="mono">{{ o.orderId }}</td>
                <td dir="auto"><a [routerLink]="['/enterprise/accounts', o.accountId]">{{ o.companyName }}</a></td>
                <td>{{ i18n.lang() === 'ar' ? o.serviceNameAr : o.serviceNameEn }}</td>
                <td>{{ o.facilityName }}</td>
                <td class="num">{{ fmt.num(o.quantity) }}</td>
                <td class="num">{{ fmt.money(o.monthlyCharge) }}</td>
                <td><app-badge [value]="o.status" /></td>
                <td class="num">
                  <span class="row" style="justify-content: flex-end; flex-wrap: nowrap">
                    @if (o.status === 'Requested') { <button class="btn btn-sm btn-primary" type="button" (click)="provision(o)">{{ 'ord.provision' | t }}</button> }
                    @if (o.status !== 'Cancelled') { <button class="btn btn-sm btn-danger" type="button" (click)="cancel(o)">{{ 'common.cancel' | t }}</button> }
                  </span>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (res.loading()) { <p class="empty">{{ 'common.loading' | t }}</p> }
      @else if ((data()?.items?.length ?? 0) === 0) { <p class="empty">{{ 'common.noResults' | t }}</p> }
      @if (data(); as d) { <app-pager [page]="d.page" [pageSize]="d.pageSize" [total]="d.total" (pageChange)="go($event)" /> }
    </div>

    @if (ordering()) { <app-order-modal (closed)="ordering.set(false)" (created)="load()" /> }
  `,
})
export class Orders {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);
  protected readonly i18n = inject(I18n);

  protected readonly res = new Resource<Paged<Order>>();
  protected readonly data = this.res.value;
  protected readonly facilities = signal<Facility[]>([]);
  protected readonly ordering = signal(false);
  protected readonly error = signal('');
  protected readonly statuses = ['Requested', 'Provisioned', 'Cancelled'];
  protected status = 'Requested';
  protected facilityId: number | null = null;
  private page = 1;

  constructor() {
    this.api.facilities().subscribe((f) => this.facilities.set(f));
    this.load();
  }

  protected search(): void { this.page = 1; this.load(); }
  protected go(page: number): void { this.page = page; this.load(); }

  protected load(): void {
    this.res.load(this.api.orders({ status: this.status, facilityId: this.facilityId, page: this.page, pageSize: 20 }));
  }

  protected provision(o: Order): void {
    this.error.set('');
    this.api.provisionOrder(o.orderId).subscribe({ next: () => this.load(), error: (e) => this.error.set(errorMessage(e)) });
  }

  protected cancel(o: Order): void {
    this.error.set('');
    this.api.cancelOrder(o.orderId).subscribe({ next: () => this.load(), error: (e) => this.error.set(errorMessage(e)) });
  }
}
