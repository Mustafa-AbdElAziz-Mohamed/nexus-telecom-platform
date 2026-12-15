import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { closedMonths } from '../core/dates';
import { Fmt } from '../core/format.service';
import { InvoiceListItem, Paged } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { InvoiceModal } from '../shared/invoice-modal';
import { Badge, Pager } from '../shared/ui';

@Component({
  selector: 'app-invoices',
  imports: [FormsModule, TPipe, Icon, Badge, Pager, InvoiceModal],
  template: `
    <div class="page-head"><div><h1>{{ 'nav.invoices' | t }}</h1><p>{{ 'inv.subtitle' | t }}</p></div></div>

    <form class="toolbar" (ngSubmit)="search()">
      <label class="field grow"><span>{{ 'inv.no' | t }}</span><input name="q" [(ngModel)]="q" [placeholder]="'inv.searchHint' | t" /></label>
      <label class="field"><span>{{ 'common.status' | t }}</span>
        <select name="status" [(ngModel)]="status" (ngModelChange)="search()">
          <option value="">{{ 'common.all' | t }}</option>
          @for (s of statuses; track s) { <option [value]="s">{{ 'v.' + s | t }}</option> }
        </select></label>
      <label class="field"><span>{{ 'inv.period' | t }}</span>
        <select name="period" [(ngModel)]="period" (ngModelChange)="search()">
          <option value="">{{ 'common.all' | t }}</option>
          @for (m of months; track m) { <option [value]="m">{{ fmt.month(m) }}</option> }
        </select></label>
      <button class="btn" type="submit"><app-icon name="search" /> {{ 'common.search' | t }}</button>
    </form>

    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }

    <div class="card flush">
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>{{ 'inv.no' | t }}</th><th>{{ 'inv.customer' | t }}</th><th>{{ 'inv.period' | t }}</th><th>{{ 'inv.due' | t }}</th><th class="num">{{ 'inv.total' | t }}</th><th>{{ 'common.status' | t }}</th></tr></thead>
          <tbody>
            @for (i of data()?.items ?? []; track i.invoiceId) {
              <tr class="clickable" (click)="selected.set(i.invoiceId)" tabindex="0" (keydown.enter)="selected.set(i.invoiceId)">
                <td class="mono">{{ i.invoiceNo }}</td>
                <td dir="auto">{{ i.customerName }}</td>
                <td>{{ fmt.month(i.periodStart) }}</td>
                <td>{{ fmt.date(i.dueDate) }}</td>
                <td class="num">{{ fmt.money(i.total) }}</td>
                <td><app-badge [value]="i.status" /></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (res.loading()) { <p class="empty">{{ 'common.loading' | t }}</p> }
      @else if ((data()?.items?.length ?? 0) === 0) { <p class="empty">{{ 'common.noResults' | t }}</p> }
      @if (data(); as d) { <app-pager [page]="d.page" [pageSize]="d.pageSize" [total]="d.total" (pageChange)="go($event)" /> }
    </div>

    @if (selected(); as id) { <app-invoice-modal [invoiceId]="id" (closed)="selected.set(null)" (changed)="load()" /> }
  `,
})
export class Invoices {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);

  protected readonly res = new Resource<Paged<InvoiceListItem>>();
  protected readonly data = this.res.value;
  protected readonly selected = signal<number | null>(null);
  protected readonly statuses = ['Issued', 'Overdue', 'Paid'];
  protected readonly months = closedMonths(6);
  protected q = '';
  protected status = '';
  protected period = '';
  private page = 1;

  constructor() {
    this.load();
  }

  protected search(): void { this.page = 1; this.load(); }
  protected go(page: number): void { this.page = page; this.load(); }

  protected load(): void {
    this.res.load(this.api.invoices({ status: this.status, period: this.period, search: this.q, page: this.page, pageSize: 20 }));
  }
}
