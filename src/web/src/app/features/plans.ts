import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { Lookups } from '../core/lookups.service';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';

@Component({
  selector: 'app-plans',
  imports: [FormsModule, TPipe, Icon],
  template: `
    <div class="page-head">
      <div><h1>{{ 'nav.plans' | t }}</h1><p>{{ 'plan.subtitle' | t }}</p></div>
      <button class="btn btn-primary" type="button" (click)="open()"><app-icon name="plus" /> {{ 'plan.new' | t }}</button>
    </div>
    @if (notice()) { <div class="alert ok" style="margin-bottom: 1rem">{{ notice() }}</div> }

    <div class="card flush">
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>{{ 'plan.code' | t }}</th><th>{{ 'cust.plan' | t }}</th><th>{{ 'common.type' | t }}</th><th class="num">{{ 'cust.fee' | t }}</th><th class="num">{{ 'plan.quota' | t }}</th><th class="num">{{ 'plan.minutes' | t }}</th><th class="num">{{ 'plan.rateMb' | t }}</th><th class="num">{{ 'plan.rateMin' | t }}</th></tr></thead>
          <tbody>
            @for (p of lookups.plans(); track p.planId) {
              <tr>
                <td class="mono">{{ p.code }}</td><td>{{ i18n.name(p) }}</td>
                <td>{{ 'svc.' + p.serviceType | t }} / {{ 'pay.' + p.paymentType | t }}</td>
                <td class="num">{{ fmt.money(p.monthlyFee) }}</td>
                <td class="num">{{ p.quotaMb > 0 ? fmt.data(p.quotaMb) : '-' }}</td>
                <td class="num">{{ p.includedMinutes > 0 ? fmt.num(p.includedMinutes) : '-' }}</td>
                <td class="num">{{ p.overageRatePerMb > 0 ? fmt.num(p.overageRatePerMb, 4) : '-' }}</td>
                <td class="num">{{ p.overageRatePerMinute > 0 ? fmt.num(p.overageRatePerMinute, 2) : '-' }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>

    @if (creating()) {
      <div class="backdrop" (click)="creating.set(false)">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head"><h2>{{ 'plan.new' | t }}</h2>
            <button class="btn btn-ghost btn-sm" type="button" (click)="creating.set(false)" [attr.aria-label]="'common.close' | t"><app-icon name="x" /></button></div>
          <div class="modal-body">
            <div class="form-grid">
              <label class="field"><span>{{ 'plan.code' | t }}</span><input name="code" [(ngModel)]="form.code" maxlength="30" dir="ltr" /></label>
              <label class="field"><span>{{ 'cust.fee' | t }}</span><input type="number" min="0" name="fee" [(ngModel)]="form.monthlyFee" /></label>
              <label class="field"><span>{{ 'plan.nameEn' | t }}</span><input name="en" [(ngModel)]="form.nameEn" dir="ltr" /></label>
              <label class="field"><span>{{ 'plan.nameAr' | t }}</span><input name="ar" [(ngModel)]="form.nameAr" dir="rtl" /></label>
              <label class="field"><span>{{ 'plan.serviceType' | t }}</span>
                <select name="st" [(ngModel)]="form.serviceType">@for (s of types; track s) { <option [value]="s">{{ 'svc.' + s | t }}</option> }</select></label>
              <label class="field"><span>{{ 'plan.paymentType' | t }}</span>
                <select name="pt" [(ngModel)]="form.paymentType"><option value="Postpaid">{{ 'pay.Postpaid' | t }}</option><option value="Prepaid">{{ 'pay.Prepaid' | t }}</option></select></label>
              <label class="field"><span>{{ 'plan.quotaMb' | t }}</span><input type="number" min="0" name="q" [(ngModel)]="form.quotaMb" /></label>
              <label class="field"><span>{{ 'plan.minutes' | t }}</span><input type="number" min="0" name="m" [(ngModel)]="form.includedMinutes" /></label>
              <label class="field"><span>{{ 'plan.rateMb' | t }}</span><input type="number" min="0" step="0.0001" name="rmb" [(ngModel)]="form.overageRatePerMb" /></label>
              <label class="field"><span>{{ 'plan.rateMin' | t }}</span><input type="number" min="0" step="0.01" name="rmin" [(ngModel)]="form.overageRatePerMinute" /></label>
            </div>
            @if (error()) { <div class="alert bad" style="margin-top: 1rem">{{ error() }}</div> }
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="creating.set(false)">{{ 'common.cancel' | t }}</button>
            <button class="btn btn-primary" type="button" (click)="save()" [disabled]="busy()">{{ 'common.create' | t }}</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class PlansPage {
  private readonly api = inject(Api);
  protected readonly lookups = inject(Lookups);
  protected readonly i18n = inject(I18n);
  protected readonly fmt = inject(Fmt);

  protected readonly types = ['Fiber', 'DSL', 'Voice', 'Mobile'];
  protected readonly creating = signal(false);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected form = this.blank();

  constructor() { this.lookups.ensure(); }

  private blank() {
    return { code: '', nameEn: '', nameAr: '', serviceType: 'Fiber', paymentType: 'Postpaid', monthlyFee: 300, quotaMb: 100000, includedMinutes: 0, overageRatePerMb: 0.0006, overageRatePerMinute: 0 };
  }

  protected open(): void { this.form = this.blank(); this.error.set(''); this.creating.set(true); }

  protected save(): void {
    this.busy.set(true);
    this.error.set('');
    this.api.createPlan({ ...this.form, speedMbps: null }).subscribe({
      next: () => { this.busy.set(false); this.creating.set(false); this.notice.set(this.i18n.t('plan.created')); this.lookups.reloadPlans(); },
      error: (e) => { this.busy.set(false); this.error.set(errorMessage(e)); },
    });
  }
}
