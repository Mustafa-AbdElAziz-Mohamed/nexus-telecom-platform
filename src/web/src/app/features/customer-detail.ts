import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { Lookups } from '../core/lookups.service';
import { CustomerDetail, Plan, Subscription } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { InvoiceModal } from '../shared/invoice-modal';
import { Badge, Kpi } from '../shared/ui';

type Dialog = { kind: 'plan' | 'add' | 'topup'; sub?: Subscription } | null;

@Component({
  selector: 'app-customer-detail',
  imports: [FormsModule, RouterLink, TPipe, Icon, Badge, Kpi, InvoiceModal],
  template: `
    <a routerLink="/customers" class="small">&larr; {{ 'cust.title' | t }}</a>
    @if (res.error()) { <div class="alert bad" style="margin-top: 1rem">{{ res.error() }}</div> }
    @if (res.loading() && !c()) { <p class="muted">{{ 'common.loading' | t }}</p> }

    @if (c(); as c) {
      <div class="page-head" style="margin-top: .6rem">
        <div>
          <h1 dir="auto">{{ c.fullName }}</h1>
          <p><span class="mono">{{ c.customerNo }}</span> &middot; {{ 'seg.' + c.segment | t }} &middot; {{ lookups.govName(c.governorateId) }}</p>
        </div>
        <div class="row"><app-badge [value]="c.status" />
          <button class="btn btn-primary" type="button" (click)="open('add')"><app-icon name="plus" /> {{ 'cust.addSub' | t }}</button></div>
      </div>

      <div class="grid cols-4" style="margin-bottom: 1.2rem">
        <app-kpi [label]="'cust.outstanding' | t" [value]="fmt.money(c.outstandingAmount)" [tone]="c.outstandingAmount > 0 ? 'warn' : 'ok'" />
        <app-kpi [label]="'cust.openTickets' | t" [value]="fmt.num(c.openTickets)" />
        <app-kpi [label]="'cust.subs' | t" [value]="fmt.num(c.subscriptions.length)" />
        <app-kpi [label]="'cust.since' | t" [value]="fmt.date(c.createdAt)" />
      </div>

      @if (notice()) { <div class="alert ok" style="margin-bottom: 1rem">{{ notice() }}</div> }
      @if (actionError()) { <div class="alert bad" style="margin-bottom: 1rem">{{ actionError() }}</div> }

      <div class="card flush" style="margin-bottom: 1.2rem">
        <div class="card-head" style="padding: 1rem 1.25rem 0"><h2>{{ 'cust.subscriptions' | t }}</h2></div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr><th>{{ 'cust.serviceNo' | t }}</th><th>{{ 'cust.plan' | t }}</th><th>{{ 'common.type' | t }}</th><th>{{ 'common.status' | t }}</th><th class="num">{{ 'cust.fee' | t }}</th><th class="num">{{ 'cust.wallet' | t }}</th><th></th></tr></thead>
            <tbody>
              @for (s of c.subscriptions; track s.subscriptionId) {
                <tr>
                  <td class="mono">{{ s.serviceNumber }}</td>
                  <td>{{ i18n.lang() === 'ar' ? s.planNameAr : s.planNameEn }}</td>
                  <td>{{ 'svc.' + s.serviceType | t }} / {{ 'pay.' + s.paymentType | t }}</td>
                  <td><app-badge [value]="s.status" /></td>
                  <td class="num">{{ fmt.money(s.monthlyFee) }}</td>
                  <td class="num">{{ s.paymentType === 'Prepaid' ? fmt.money(s.walletBalance) : '-' }}</td>
                  <td class="num">
                    @if (s.status !== 'Terminated') {
                      <span class="row" style="justify-content: flex-end; flex-wrap: nowrap">
                        <button class="btn btn-sm" type="button" (click)="open('plan', s)">{{ 'cust.changePlan' | t }}</button>
                        @if (s.paymentType === 'Prepaid') { <button class="btn btn-sm" type="button" (click)="open('topup', s)">{{ 'cust.topUp' | t }}</button> }
                        @if (s.status === 'Active') { <button class="btn btn-sm" type="button" (click)="setStatus(s, 'Suspended')">{{ 'cust.suspend' | t }}</button> }
                        @else { <button class="btn btn-sm" type="button" (click)="setStatus(s, 'Active')">{{ 'cust.reactivate' | t }}</button> }
                        <button class="btn btn-sm btn-danger" type="button" (click)="confirmTerminate(s)">{{ 'cust.terminate' | t }}</button>
                      </span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card flush">
        <div class="card-head" style="padding: 1rem 1.25rem 0"><h2>{{ 'cust.recentInvoices' | t }}</h2></div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr><th>{{ 'inv.no' | t }}</th><th>{{ 'inv.period' | t }}</th><th>{{ 'inv.due' | t }}</th><th class="num">{{ 'inv.total' | t }}</th><th>{{ 'common.status' | t }}</th></tr></thead>
            <tbody>
              @for (i of c.recentInvoices; track i.invoiceId) {
                <tr class="clickable" (click)="invoiceId.set(i.invoiceId)">
                  <td class="mono">{{ i.invoiceNo }}</td><td>{{ fmt.month(i.periodStart) }}</td><td>{{ fmt.date(i.dueDate) }}</td>
                  <td class="num">{{ fmt.money(i.total) }}</td><td><app-badge [value]="i.status" /></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        @if (c.recentInvoices.length === 0) { <p class="empty">{{ 'common.noResults' | t }}</p> }
      </div>
    }

    @if (dialog(); as dlg) {
      <div class="backdrop" (click)="dialog.set(null)">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <h2>@switch (dlg.kind) { @case ('plan') { {{ 'cust.changePlan' | t }} } @case ('add') { {{ 'cust.addSub' | t }} } @case ('topup') { {{ 'cust.topUp' | t }} } }</h2>
            <button class="btn btn-ghost btn-sm" type="button" (click)="dialog.set(null)" [attr.aria-label]="'common.close' | t"><app-icon name="x" /></button>
          </div>
          <div class="modal-body stack">
            @if (dlg.kind === 'topup') {
              <div class="form-grid">
                <label class="field"><span>{{ 'cust.amount' | t }}</span><input type="number" min="10" max="5000" name="amount" [(ngModel)]="amount" /></label>
                <label class="field"><span>{{ 'inv.method' | t }}</span>
                  <select name="method" [(ngModel)]="method">@for (m of methods; track m) { <option [value]="m">{{ 'method.' + m | t }}</option> }</select></label>
              </div>
            } @else {
              <label class="field"><span>{{ 'cust.plan' | t }}</span>
                <select name="plan" [(ngModel)]="planId">
                  @for (p of dialogPlans(); track p.planId) { <option [ngValue]="p.planId">{{ i18n.name(p) }} - {{ fmt.money(p.monthlyFee) }} ({{ 'pay.' + p.paymentType | t }})</option> }
                </select></label>
            }
            @if (dialogError()) { <div class="alert bad">{{ dialogError() }}</div> }
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="dialog.set(null)">{{ 'common.cancel' | t }}</button>
            <button class="btn btn-primary" type="button" (click)="confirm(dlg)" [disabled]="busy()">{{ 'common.confirm' | t }}</button>
          </div>
        </div>
      </div>
    }

    @if (invoiceId(); as id) { <app-invoice-modal [invoiceId]="id" (closed)="invoiceId.set(null)" (changed)="reload()" /> }
  `,
})
export class CustomerDetailPage {
  private readonly api = inject(Api);
  protected readonly lookups = inject(Lookups);
  protected readonly i18n = inject(I18n);
  protected readonly fmt = inject(Fmt);

  readonly id = input.required<string>();

  protected readonly res = new Resource<CustomerDetail>();
  protected readonly c = this.res.value;
  protected readonly dialog = signal<Dialog>(null);
  protected readonly invoiceId = signal<number | null>(null);
  protected readonly notice = signal('');
  protected readonly actionError = signal('');
  protected readonly dialogError = signal('');
  protected readonly busy = signal(false);
  protected readonly methods = ['Card', 'Fawry', 'Wallet', 'Cash', 'Bank'];
  protected planId: number | null = null;
  protected amount = 100;
  protected method = 'Card';

  protected readonly sortedPlans = computed(() => this.lookups.plans().filter((p) => p.isActive));

  constructor() {
    this.lookups.ensure();
    queueMicrotask(() => this.reload());
  }

  protected reload(): void {
    this.res.load(this.api.customer(Number(this.id())));
  }

  protected readonly dialogPlans = signal<Plan[]>([]);

  protected open(kind: 'plan' | 'add' | 'topup', sub?: Subscription): void {
    const plans = this.sortedPlans();
    const list = kind === 'plan' && sub ? plans.filter((p) => p.serviceType === sub.serviceType && p.planId !== sub.planId) : plans;
    this.dialogPlans.set(list);
    this.planId = list[0]?.planId ?? null;
    this.dialogError.set('');
    this.dialog.set({ kind, sub });
  }

  protected confirm(dlg: NonNullable<Dialog>): void {
    this.busy.set(true);
    this.dialogError.set('');
    const done = (message: string) => () => { this.busy.set(false); this.dialog.set(null); this.notice.set(message); this.reload(); };
    const fail = (e: unknown) => { this.busy.set(false); this.dialogError.set(errorMessage(e)); };

    if (dlg.kind === 'topup' && dlg.sub) {
      this.api.topUp(dlg.sub.subscriptionId, this.amount, this.method).subscribe({ next: done(this.i18n.t('cust.topUpOk')), error: fail });
    } else if (dlg.kind === 'plan' && dlg.sub && this.planId) {
      this.api.changePlan(dlg.sub.subscriptionId, this.planId).subscribe({ next: done(this.i18n.t('cust.planChanged')), error: fail });
    } else if (dlg.kind === 'add' && this.planId) {
      this.api.createSubscription(Number(this.id()), this.planId).subscribe({ next: done(this.i18n.t('cust.subAdded')), error: fail });
    } else {
      this.busy.set(false);
    }
  }

  protected setStatus(s: Subscription, status: string): void {
    this.actionError.set('');
    this.api.changeSubscriptionStatus(s.subscriptionId, status).subscribe({
      next: () => { this.notice.set(this.i18n.t('cust.statusChanged')); this.reload(); },
      error: (e) => this.actionError.set(errorMessage(e)),
    });
  }

  protected confirmTerminate(s: Subscription): void {
    if (confirm(this.i18n.t('cust.terminateConfirm', { no: s.serviceNumber }))) this.setStatus(s, 'Terminated');
  }
}
