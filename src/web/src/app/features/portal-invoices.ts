import { Component, inject, signal } from '@angular/core';
import { Api } from '../core/api.service';
import { Fmt } from '../core/format.service';
import { InvoiceListItem, Paged } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { InvoiceModal } from '../shared/invoice-modal';
import { Badge, Pager } from '../shared/ui';

@Component({
  selector: 'app-portal-invoices',
  imports: [TPipe, Badge, Pager, InvoiceModal],
  template: `
    <div class="page-head"><div><h1>{{ 'nav.myInvoices' | t }}</h1><p>{{ 'portal.invoicesSubtitle' | t }}</p></div></div>
    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }
    <div class="card flush">
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>{{ 'inv.no' | t }}</th><th>{{ 'inv.period' | t }}</th><th>{{ 'inv.due' | t }}</th><th class="num">{{ 'inv.total' | t }}</th><th>{{ 'common.status' | t }}</th></tr></thead>
          <tbody>
            @for (i of data()?.items ?? []; track i.invoiceId) {
              <tr class="clickable" (click)="selected.set(i.invoiceId)" tabindex="0" (keydown.enter)="selected.set(i.invoiceId)">
                <td class="mono">{{ i.invoiceNo }}</td><td>{{ fmt.month(i.periodStart) }}</td><td>{{ fmt.date(i.dueDate) }}</td>
                <td class="num">{{ fmt.money(i.total) }}</td><td><app-badge [value]="i.status" /></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (res.loading()) { <p class="empty">{{ 'common.loading' | t }}</p> }
      @else if ((data()?.items?.length ?? 0) === 0) { <p class="empty">{{ 'common.noResults' | t }}</p> }
      @if (data(); as d) { <app-pager [page]="d.page" [pageSize]="d.pageSize" [total]="d.total" (pageChange)="go($event)" /> }
    </div>
    @if (selected(); as id) { <app-invoice-modal [invoiceId]="id" [portal]="true" (closed)="selected.set(null)" (changed)="load()" /> }
  `,
})
export class PortalInvoices {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);
  protected readonly res = new Resource<Paged<InvoiceListItem>>();
  protected readonly data = this.res.value;
  protected readonly selected = signal<number | null>(null);
  private page = 1;

  constructor() { this.load(); }
  protected go(page: number): void { this.page = page; this.load(); }
  protected load(): void { this.res.load(this.api.portalInvoices(this.page)); }
}
