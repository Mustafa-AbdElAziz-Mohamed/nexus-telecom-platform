import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { Lookups } from '../core/lookups.service';
import { CustomerListItem, Paged } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { Badge, Pager } from '../shared/ui';

@Component({
  selector: 'app-customers',
  imports: [FormsModule, TPipe, Icon, Badge, Pager],
  template: `
    <div class="page-head">
      <div><h1>{{ 'cust.title' | t }}</h1><p>{{ 'cust.subtitle' | t }}</p></div>
      <button class="btn btn-primary" type="button" (click)="openNew()"><app-icon name="plus" /> {{ 'cust.new' | t }}</button>
    </div>

    <form class="toolbar" (ngSubmit)="search()">
      <label class="field grow"><span>{{ 'common.search' | t }}</span>
        <input name="q" [(ngModel)]="q" [placeholder]="'cust.searchHint' | t" /></label>
      <label class="field"><span>{{ 'cust.segment' | t }}</span>
        <select name="segment" [(ngModel)]="segment" (ngModelChange)="search()">
          <option value="">{{ 'common.all' | t }}</option>
          @for (s of segments; track s) { <option [value]="s">{{ 'seg.' + s | t }}</option> }
        </select></label>
      <label class="field"><span>{{ 'common.status' | t }}</span>
        <select name="status" [(ngModel)]="status" (ngModelChange)="search()">
          <option value="">{{ 'common.all' | t }}</option>
          @for (s of statuses; track s) { <option [value]="s">{{ 'v.' + s | t }}</option> }
        </select></label>
      <label class="field"><span>{{ 'cust.governorate' | t }}</span>
        <select name="gov" [(ngModel)]="governorateId" (ngModelChange)="search()">
          <option [ngValue]="null">{{ 'common.all' | t }}</option>
          @for (g of lookups.governorates(); track g.governorateId) { <option [ngValue]="g.governorateId">{{ i18n.name(g) }}</option> }
        </select></label>
      <button class="btn" type="submit"><app-icon name="search" /> {{ 'common.search' | t }}</button>
    </form>

    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }

    <div class="card flush">
      <div class="table-wrap">
        <table class="data">
          <thead><tr>
            <th>{{ 'cust.no' | t }}</th><th>{{ 'cust.name' | t }}</th><th>{{ 'cust.segment' | t }}</th><th>{{ 'cust.phone' | t }}</th>
            <th>{{ 'cust.governorate' | t }}</th><th>{{ 'common.status' | t }}</th><th class="num">{{ 'cust.subs' | t }}</th>
          </tr></thead>
          <tbody>
            @for (c of data()?.items ?? []; track c.customerId) {
              <tr class="clickable" (click)="open(c)" tabindex="0" (keydown.enter)="open(c)">
                <td class="mono">{{ c.customerNo }}</td>
                <td dir="auto"><strong>{{ c.fullName }}</strong></td>
                <td>{{ 'seg.' + c.segment | t }}</td>
                <td class="mono" dir="ltr">{{ c.phone }}</td>
                <td>{{ lookups.govName(c.governorateId) }}</td>
                <td><app-badge [value]="c.status" /></td>
                <td class="num">{{ c.subscriptionCount }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (res.loading()) { <p class="empty">{{ 'common.loading' | t }}</p> }
      @else if ((data()?.items?.length ?? 0) === 0) { <p class="empty">{{ 'common.noResults' | t }}</p> }
      @if (data(); as d) { <app-pager [page]="d.page" [pageSize]="d.pageSize" [total]="d.total" (pageChange)="go($event)" /> }
    </div>

    @if (creating()) {
      <div class="backdrop" (click)="creating.set(false)">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head"><h2>{{ 'cust.new' | t }}</h2>
            <button class="btn btn-ghost btn-sm" type="button" (click)="creating.set(false)" [attr.aria-label]="'common.close' | t"><app-icon name="x" /></button></div>
          <div class="modal-body">
            <div class="form-grid">
              <label class="field wide"><span>{{ 'cust.name' | t }}</span><input name="n" [(ngModel)]="form.fullName" maxlength="200" dir="auto" /></label>
              <label class="field"><span>{{ 'cust.segment' | t }}</span>
                <select name="s" [(ngModel)]="form.segment">@for (s of segments; track s) { <option [value]="s">{{ 'seg.' + s | t }}</option> }</select></label>
              <label class="field"><span>{{ 'cust.governorate' | t }}</span>
                <select name="g" [(ngModel)]="form.governorateId">@for (g of lookups.governorates(); track g.governorateId) { <option [ngValue]="g.governorateId">{{ i18n.name(g) }}</option> }</select></label>
              <label class="field"><span>{{ 'cust.phone' | t }}</span><input name="p" [(ngModel)]="form.phone" dir="ltr" inputmode="tel" /></label>
              <label class="field"><span>{{ 'cust.email' | t }}</span><input name="e" type="email" [(ngModel)]="form.email" dir="ltr" /></label>
            </div>
            @if (formError()) { <div class="alert bad" style="margin-top: 1rem">{{ formError() }}</div> }
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="creating.set(false)">{{ 'common.cancel' | t }}</button>
            <button class="btn btn-primary" type="button" (click)="create()" [disabled]="saving()">{{ 'common.create' | t }}</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class Customers {
  private readonly api = inject(Api);
  private readonly router = inject(Router);
  protected readonly lookups = inject(Lookups);
  protected readonly i18n = inject(I18n);
  protected readonly fmt = inject(Fmt);

  protected readonly res = new Resource<Paged<CustomerListItem>>();
  protected readonly data = this.res.value;
  protected readonly segments = ['Residential', 'SME', 'Corporate'];
  protected readonly statuses = ['Active', 'Suspended', 'Closed'];

  protected q = '';
  protected segment = '';
  protected status = '';
  protected governorateId: number | null = null;
  private page = 1;

  protected readonly creating = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal('');
  protected form = { fullName: '', segment: 'Residential', governorateId: 1, phone: '', email: '' };

  constructor() {
    this.lookups.ensure();
    this.load();
  }

  protected search(): void { this.page = 1; this.load(); }
  protected go(page: number): void { this.page = page; this.load(); }

  private load(): void {
    this.res.load(this.api.customers({ search: this.q, segment: this.segment, status: this.status, governorateId: this.governorateId, page: this.page, pageSize: 20 }));
  }

  protected open(c: CustomerListItem): void { void this.router.navigate(['/customers', c.customerId]); }

  protected openNew(): void {
    this.form = { fullName: '', segment: 'Residential', governorateId: 1, phone: '', email: '' };
    this.formError.set('');
    this.creating.set(true);
  }

  protected create(): void {
    this.saving.set(true);
    this.formError.set('');
    this.api.createCustomer({ ...this.form, phone: this.form.phone || null, email: this.form.email || null }).subscribe({
      next: (c) => { this.saving.set(false); this.creating.set(false); void this.router.navigate(['/customers', c.customerId]); },
      error: (e) => { this.saving.set(false); this.formError.set(errorMessage(e)); },
    });
  }
}
