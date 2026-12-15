import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { Lookups } from '../core/lookups.service';
import { PortalOverview, PortalSubscription } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { InvoiceModal } from '../shared/invoice-modal';
import { Badge, Kpi, Meter } from '../shared/ui';

@Component({
  selector: 'app-portal-home',
  imports: [FormsModule, RouterLink, TPipe, Icon, Badge, Kpi, Meter, InvoiceModal],
  template: `
    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }
    @if (res.loading() && !o()) { <p class="muted">{{ 'common.loading' | t }}</p> }

    @if (o(); as o) {
      <div class="page-head">
        <div><h1 dir="auto">{{ 'portal.welcome' | t: { name: o.fullName } }}</h1><p>{{ 'portal.customerNo' | t }}: <span class="mono">{{ o.customerNo }}</span> &middot; {{ lookups.govName(o.governorateId) }}</p></div>
      </div>

      @if (notice()) { <div class="alert ok" style="margin-bottom: 1rem">{{ notice() }}</div> }

      <div class="grid cols-3" style="margin-bottom: 1.2rem">
        <app-kpi [label]="'cust.outstanding' | t" [value]="fmt.money(o.outstandingAmount)" [hint]="o.overdueInvoices > 0 ? (fmt.num(o.overdueInvoices) + ' ' + ('portal.overdue' | t)) : ''" [tone]="o.outstandingAmount > 0 ? 'warn' : 'ok'" />
        <app-kpi [label]="'cust.openTickets' | t" [value]="fmt.num(o.openTickets)" />
        <app-kpi [label]="'cust.subs' | t" [value]="fmt.num(o.subscriptions.length)" />
      </div>

      <h2 style="margin-bottom: .7rem">{{ 'portal.myServices' | t }}</h2>
      <div class="grid cols-2" style="margin-bottom: 1.4rem">
        @for (s of o.subscriptions; track s.subscription.subscriptionId) {
          <div class="card">
            <div class="row between">
              <div><strong>{{ i18n.lang() === 'ar' ? s.subscription.planNameAr : s.subscription.planNameEn }}</strong>
                <div class="small muted"><span class="mono">{{ s.subscription.serviceNumber }}</span> &middot; {{ 'svc.' + s.subscription.serviceType | t }}</div></div>
              <app-badge [value]="s.subscription.status" />
            </div>

            @if (s.quotaMb > 0) {
              <div class="small row between" style="margin-top: 1rem"><span>{{ 'portal.dataUsed' | t }}</span><span>{{ fmt.data(s.usedDataMb) }} / {{ fmt.data(s.quotaMb) }}</span></div>
              <app-meter [value]="s.usedDataMb / s.quotaMb" [tone]="s.usedDataMb > s.quotaMb ? 'bad' : s.usedDataMb > s.quotaMb * 0.8 ? 'warn' : 'ok'" />
            }
            @if (s.includedMinutes > 0) {
              <div class="small row between" style="margin-top: .8rem"><span>{{ 'portal.minutesUsed' | t }}</span><span>{{ fmt.num(s.usedVoiceMinutes) }} / {{ fmt.num(s.includedMinutes) }}</span></div>
              <app-meter [value]="s.usedVoiceMinutes / s.includedMinutes" [tone]="s.usedVoiceMinutes > s.includedMinutes ? 'bad' : 'ok'" />
            }

            <div class="row between" style="margin-top: 1rem">
              @if (s.subscription.paymentType === 'Postpaid') {
                <div><div class="small muted">{{ 'portal.estimate' | t }}</div><strong style="font-size: 1.2rem">{{ fmt.money(s.estimatedBill) }}</strong></div>
              } @else {
                <div><div class="small muted">{{ 'cust.wallet' | t }}</div><strong style="font-size: 1.2rem">{{ fmt.money(s.subscription.walletBalance) }}</strong></div>
                <button class="btn btn-accent btn-sm" type="button" (click)="startTopUp(s)"><app-icon name="plus" /> {{ 'cust.topUp' | t }}</button>
              }
            </div>
          </div>
        }
      </div>

      <div class="grid cols-main">
        <div class="card flush">
          <div class="card-head" style="padding: 1rem 1.25rem 0"><h2>{{ 'cust.recentInvoices' | t }}</h2><a routerLink="/portal/invoices" class="small">{{ 'common.viewAll' | t }}</a></div>
          <div class="table-wrap">
            <table class="data">
              <thead><tr><th>{{ 'inv.period' | t }}</th><th>{{ 'inv.due' | t }}</th><th class="num">{{ 'inv.total' | t }}</th><th>{{ 'common.status' | t }}</th></tr></thead>
              <tbody>
                @for (i of o.recentInvoices; track i.invoiceId) {
                  <tr class="clickable" (click)="invoiceId.set(i.invoiceId)">
                    <td>{{ fmt.month(i.periodStart) }}</td><td>{{ fmt.date(i.dueDate) }}</td><td class="num">{{ fmt.money(i.total) }}</td><td><app-badge [value]="i.status" /></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (o.recentInvoices.length === 0) { <p class="empty">{{ 'common.noResults' | t }}</p> }
        </div>
        <div class="card">
          <h2>{{ 'portal.payments' | t }}</h2>
          <div class="stack" style="gap: .6rem">
            @for (p of o.recentPayments; track p.paymentId) {
              <div class="row between small"><span>{{ fmt.date(p.paidAt) }} &middot; {{ 'method.' + p.method | t }}<span class="muted"> ({{ 'pt.' + p.paymentType | t }})</span></span><strong>{{ fmt.money(p.amount) }}</strong></div>
            }
            @if (o.recentPayments.length === 0) { <p class="muted small">{{ 'common.noResults' | t }}</p> }
          </div>
        </div>
      </div>
    }

    @if (topUp(); as t) {
      <div class="backdrop" (click)="topUp.set(null)">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head"><h2>{{ 'cust.topUp' | t }}</h2>
            <button class="btn btn-ghost btn-sm" type="button" (click)="topUp.set(null)" [attr.aria-label]="'common.close' | t"><app-icon name="x" /></button></div>
          <div class="modal-body stack">
            <div class="form-grid">
              <label class="field"><span>{{ 'cust.amount' | t }}</span><input type="number" min="10" max="5000" name="amount" [(ngModel)]="amount" /></label>
              <label class="field"><span>{{ 'inv.method' | t }}</span>
                <select name="method" [(ngModel)]="method"><option value="Card">{{ 'method.Card' | t }}</option><option value="Fawry">{{ 'method.Fawry' | t }}</option><option value="Wallet">{{ 'method.Wallet' | t }}</option></select></label>
            </div>
            @if (topUpError()) { <div class="alert bad">{{ topUpError() }}</div> }
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="topUp.set(null)">{{ 'common.cancel' | t }}</button>
            <button class="btn btn-primary" type="button" (click)="submitTopUp(t)" [disabled]="busy()">{{ 'common.confirm' | t }}</button>
          </div>
        </div>
      </div>
    }

    @if (invoiceId(); as id) { <app-invoice-modal [invoiceId]="id" [portal]="true" (closed)="invoiceId.set(null)" (changed)="reload()" /> }
  `,
})
export class PortalHome {
  private readonly api = inject(Api);
  protected readonly lookups = inject(Lookups);
  protected readonly fmt = inject(Fmt);
  protected readonly i18n = inject(I18n);

  protected readonly res = new Resource<PortalOverview>();
  protected readonly o = this.res.value;
  protected readonly invoiceId = signal<number | null>(null);
  protected readonly topUp = signal<PortalSubscription | null>(null);
  protected readonly topUpError = signal('');
  protected readonly notice = signal('');
  protected readonly busy = signal(false);
  protected amount = 100;
  protected method = 'Card';

  constructor() {
    this.lookups.ensure();
    this.reload();
  }

  protected reload(): void { this.res.load(this.api.portalOverview()); }

  protected startTopUp(s: PortalSubscription): void {
    this.topUpError.set('');
    this.topUp.set(s);
  }

  protected submitTopUp(s: PortalSubscription): void {
    this.busy.set(true);
    this.topUpError.set('');
    this.api.portalTopUp(s.subscription.subscriptionId, this.amount, this.method).subscribe({
      next: () => { this.busy.set(false); this.topUp.set(null); this.notice.set(this.i18n.t('cust.topUpOk')); this.reload(); },
      error: (e) => { this.busy.set(false); this.topUpError.set(errorMessage(e)); },
    });
  }
}
