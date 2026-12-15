import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api } from '../core/api.service';
import { Fmt } from '../core/format.service';
import { AccountListItem, Paged } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { Pager } from '../shared/ui';

@Component({
  selector: 'app-accounts',
  imports: [FormsModule, TPipe, Icon, Pager],
  template: `
    <div class="page-head"><div><h1>{{ 'nav.accounts' | t }}</h1><p>{{ 'acc.subtitle' | t }}</p></div></div>

    <form class="toolbar" (ngSubmit)="search()">
      <label class="field grow"><span>{{ 'common.search' | t }}</span><input name="q" [(ngModel)]="q" [placeholder]="'acc.searchHint' | t" /></label>
      <button class="btn" type="submit"><app-icon name="search" /> {{ 'common.search' | t }}</button>
    </form>

    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }

    <div class="card flush">
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>{{ 'acc.company' | t }}</th><th>{{ 'acc.industry' | t }}</th><th>{{ 'acc.manager' | t }}</th><th>{{ 'acc.contractEnd' | t }}</th><th class="num">{{ 'acc.orders' | t }}</th><th class="num">{{ 'acc.mrr' | t }}</th></tr></thead>
          <tbody>
            @for (a of data()?.items ?? []; track a.accountId) {
              <tr class="clickable" (click)="open(a)" tabindex="0" (keydown.enter)="open(a)">
                <td dir="auto"><strong>{{ a.companyName }}</strong></td>
                <td>{{ 'ind.' + a.industry | t }}</td>
                <td>{{ a.accountManager }}</td>
                <td>{{ fmt.date(a.contractEnd) }}</td>
                <td class="num">{{ a.provisionedOrders }}</td>
                <td class="num">{{ fmt.money(a.monthlyRecurring) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (res.loading()) { <p class="empty">{{ 'common.loading' | t }}</p> }
      @else if ((data()?.items?.length ?? 0) === 0) { <p class="empty">{{ 'common.noResults' | t }}</p> }
      @if (data(); as d) { <app-pager [page]="d.page" [pageSize]="d.pageSize" [total]="d.total" (pageChange)="go($event)" /> }
    </div>
  `,
})
export class Accounts {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly fmt = inject(Fmt);
  protected readonly res = new Resource<Paged<AccountListItem>>();
  protected readonly data = this.res.value;
  protected q = '';
  private page = 1;

  constructor() { this.load(); }
  protected search(): void { this.page = 1; this.load(); }
  protected go(page: number): void { this.page = page; this.load(); }
  private load(): void { this.res.load(this.api.accounts(this.q, this.page)); }
  protected open(a: AccountListItem): void { void this.router.navigate(['/enterprise/accounts', a.accountId]); }
}
