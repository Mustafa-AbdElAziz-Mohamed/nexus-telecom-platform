import { Component, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { InvoiceDetail } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from './icon';
import { Badge } from './ui';

/** Invoice with its lines and a "pay" action. Used by staff pages and by the customer portal. */
@Component({
  selector: 'app-invoice-modal',
  imports: [FormsModule, TPipe, Icon, Badge],
  template: `
    <div class="backdrop" (click)="closed.emit()">
      <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="modal-head">
          <h2>{{ 'inv.title' | t }} <span class="mono">{{ res.value()?.invoiceNo }}</span></h2>
          <button class="btn btn-ghost btn-sm" type="button" (click)="closed.emit()" [attr.aria-label]="'common.close' | t"><app-icon name="x" /></button>
        </div>
        <div class="modal-body stack">
          @if (res.loading()) { <p class="muted">{{ 'common.loading' | t }}</p> }
          @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }
          @if (res.value(); as inv) {
            <dl class="facts">
              <dt>{{ 'inv.customer' | t }}</dt><dd dir="auto">{{ inv.customerName }}</dd>
              <dt>{{ 'inv.service' | t }}</dt><dd class="mono">{{ inv.serviceNumber }}</dd>
              <dt>{{ 'inv.period' | t }}</dt><dd>{{ fmt.date(inv.periodStart) }} - {{ fmt.date(inv.periodEnd) }}</dd>
              <dt>{{ 'inv.due' | t }}</dt><dd>{{ fmt.date(inv.dueDate) }}</dd>
              <dt>{{ 'common.status' | t }}</dt><dd><app-badge [value]="inv.status" /></dd>
              @if (inv.paidAt) { <dt>{{ 'inv.paidOn' | t }}</dt><dd>{{ fmt.dateTime(inv.paidAt) }}</dd> }
            </dl>

            <div class="table-wrap">
              <table class="data">
                <thead><tr><th>{{ 'inv.item' | t }}</th><th class="num">{{ 'inv.qty' | t }}</th><th class="num">{{ 'inv.unit' | t }}</th><th class="num">{{ 'inv.amount' | t }}</th></tr></thead>
                <tbody>
                  @for (line of inv.lines; track $index) {
                    <tr>
                      <td>{{ 'line.' + line.lineType | t }}</td>
                      <td class="num">{{ fmt.num(line.quantity, line.lineType === 'MonthlyFee' ? 0 : 1) }}</td>
                      <td class="num">{{ fmt.num(line.unitPrice, 4) }}</td>
                      <td class="num">{{ fmt.money(line.amount) }}</td>
                    </tr>
                  }
                </tbody>
                <tfoot>
                  <tr><td colspan="3" class="num muted">{{ 'inv.subtotal' | t }}</td><td class="num">{{ fmt.money(inv.subtotal) }}</td></tr>
                  <tr><td colspan="3" class="num muted">{{ 'inv.vat' | t }}</td><td class="num">{{ fmt.money(inv.vatAmount) }}</td></tr>
                  <tr><td colspan="3" class="num"><strong>{{ 'inv.total' | t }}</strong></td><td class="num"><strong>{{ fmt.money(inv.total) }}</strong></td></tr>
                </tfoot>
              </table>
            </div>

            @if (done()) { <div class="alert ok">{{ 'inv.paidOk' | t }}</div> }
            @if (payError()) { <div class="alert bad">{{ payError() }}</div> }
          }
        </div>
        @if (res.value(); as inv) {
          @if (inv.outstanding > 0) {
            <div class="modal-foot">
              <label class="field" style="min-width: 150px">
                <span>{{ 'inv.method' | t }}</span>
                <select [(ngModel)]="method" name="method">
                  @for (m of methods; track m) { <option [value]="m">{{ 'method.' + m | t }}</option> }
                </select>
              </label>
              <button class="btn btn-accent" type="button" (click)="pay(inv.invoiceId)" [disabled]="paying()">
                <app-icon name="card" /> {{ 'inv.pay' | t: { amount: fmt.money(inv.outstanding) } }}
              </button>
            </div>
          }
        }
      </div>
    </div>
  `,
})
export class InvoiceModal {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);

  readonly invoiceId = input.required<number>();
  /** true: use the customer-portal endpoints (a customer only sees their own invoices). */
  readonly portal = input<boolean>(false);
  readonly closed = output<void>();
  readonly changed = output<void>();

  protected readonly res = new Resource<InvoiceDetail>();
  protected readonly paying = signal(false);
  protected readonly done = signal(false);
  protected readonly payError = signal('');
  protected method = 'Card';
  protected readonly methods = ['Card', 'Fawry', 'Wallet', 'Cash', 'Bank'];

  constructor() {
    queueMicrotask(() => this.reload());
  }

  private reload(): void {
    const id = this.invoiceId();
    this.res.load(this.portal() ? this.api.portalInvoice(id) : this.api.invoice(id));
  }

  protected pay(id: number): void {
    this.paying.set(true);
    this.payError.set('');
    const call = this.portal() ? this.api.portalPay(id, this.method) : this.api.payInvoice(id, this.method);
    call.subscribe({
      next: (inv) => { this.res.value.set(inv); this.paying.set(false); this.done.set(true); this.changed.emit(); },
      error: (e) => { this.paying.set(false); this.payError.set(errorMessage(e)); },
    });
  }
}
