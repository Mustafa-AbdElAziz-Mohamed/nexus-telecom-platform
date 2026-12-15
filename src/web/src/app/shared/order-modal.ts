import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { AccountListItem, CapacityCheck, CatalogItem, Facility } from '../core/models';
import { TPipe } from '../core/t.pipe';
import { Icon } from './icon';
import { Meter } from './ui';

/** New data-center order with a live capacity check before the order is placed. */
@Component({
  selector: 'app-order-modal',
  imports: [FormsModule, TPipe, Icon, Meter],
  template: `
    <div class="backdrop" (click)="closed.emit()">
      <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
        <div class="modal-head">
          <h2>{{ 'ord.new' | t }}</h2>
          <button class="btn btn-ghost btn-sm" type="button" (click)="closed.emit()" [attr.aria-label]="'common.close' | t"><app-icon name="x" /></button>
        </div>
        <div class="modal-body stack">
          @if (!accountId()) {
            <div class="field">
              <span>{{ 'ord.account' | t }}</span>
              <input [(ngModel)]="accountSearch" name="accountSearch" (input)="searchAccounts()" [placeholder]="'ord.searchAccount' | t" />
              @if (accountResults().length > 0 && !chosen()) {
                <div class="card flush" style="max-height: 180px; overflow: auto">
                  @for (a of accountResults(); track a.accountId) {
                    <button type="button" class="btn btn-ghost" style="width: 100%; justify-content: flex-start" (click)="choose(a)"><span dir="auto">{{ a.companyName }}</span></button>
                  }
                </div>
              }
              @if (chosen(); as c) { <span class="small">{{ 'ord.selected' | t }}: <strong dir="auto">{{ c.companyName }}</strong></span> }
            </div>
          }
          <div class="form-grid">
            <label class="field">
              <span>{{ 'ord.service' | t }}</span>
              <select [(ngModel)]="serviceId" name="serviceId" (ngModelChange)="check()">
                @for (s of catalog(); track s.serviceId) { <option [ngValue]="s.serviceId">{{ i18n.name(s) }} ({{ fmt.money(s.monthlyUnitPrice) }})</option> }
              </select>
            </label>
            <label class="field">
              <span>{{ 'ord.facility' | t }}</span>
              <select [(ngModel)]="facilityId" name="facilityId" (ngModelChange)="check()">
                @for (f of facilities(); track f.facilityId) { <option [ngValue]="f.facilityId">{{ f.name }}</option> }
              </select>
            </label>
            <label class="field">
              <span>{{ 'ord.quantity' | t }}</span>
              <input type="number" min="1" max="1000" [(ngModel)]="quantity" name="quantity" (ngModelChange)="check()" />
            </label>
            <div class="field">
              <span>{{ 'ord.monthly' | t }}</span>
              <strong style="padding-top: .35rem">{{ fmt.money(monthly()) }}</strong>
            </div>
            <label class="field wide">
              <span>{{ 'ord.notes' | t }}</span>
              <textarea [(ngModel)]="notes" name="notes" rows="2" maxlength="500"></textarea>
            </label>
          </div>

          @if (capacity(); as c) {
            <div class="card" [style.borderColor]="c.allowed ? 'var(--ok)' : 'var(--bad)'">
              <div class="row between">
                <strong>{{ 'ord.capacityCheck' | t }}</strong>
                <span [class]="'badge ' + (c.allowed ? 'ok' : 'bad')">{{ (c.allowed ? 'ord.fits' : 'ord.noFit') | t }}</span>
              </div>
              <p class="small muted" style="margin: .35rem 0 .7rem">{{ 'ord.afterOrder' | t }}</p>
              <div class="small row between"><span>{{ 'ent.racks' | t }}</span><span>{{ fmt.pct(c.rackUtilizationAfter, 0) }}</span></div>
              <app-meter [value]="c.rackUtilizationAfter" [tone]="tone(c.rackUtilizationAfter)" />
              <div class="small row between" style="margin-top:.6rem"><span>{{ 'ent.power' | t }}</span><span>{{ fmt.pct(c.powerUtilizationAfter, 0) }}</span></div>
              <app-meter [value]="c.powerUtilizationAfter" [tone]="tone(c.powerUtilizationAfter)" />
              @if (c.reason) { <p class="small" style="margin-top:.6rem; color: var(--bad)">{{ c.reason }}</p> }
            </div>
          }
          @if (error()) { <div class="alert bad">{{ error() }}</div> }
        </div>
        <div class="modal-foot">
          <button class="btn" type="button" (click)="closed.emit()">{{ 'common.cancel' | t }}</button>
          <button class="btn btn-primary" type="button" (click)="submit()" [disabled]="busy()">{{ 'ord.submit' | t }}</button>
        </div>
      </div>
    </div>
  `,
})
export class OrderModal {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);
  protected readonly i18n = inject(I18n);

  /** Preselected account (from the account page). Without it the user searches for one. */
  readonly accountId = input<number | null>(null);
  readonly closed = output<void>();
  readonly created = output<void>();

  protected readonly catalog = signal<CatalogItem[]>([]);
  protected readonly facilities = signal<Facility[]>([]);
  protected readonly capacity = signal<CapacityCheck | null>(null);
  protected readonly accountResults = signal<AccountListItem[]>([]);
  protected readonly chosen = signal<AccountListItem | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected accountSearch = '';
  protected serviceId: number | null = null;
  protected facilityId: number | null = null;
  protected quantity = 1;
  protected notes = '';
  private readonly selectedService = signal<CatalogItem | null>(null);
  protected readonly monthly = computed(() => (this.selectedService()?.monthlyUnitPrice ?? 0) * Math.max(0, this.quantity));

  constructor() {
    this.api.catalog().subscribe((c) => {
      this.catalog.set(c);
      this.serviceId = c[0]?.serviceId ?? null;
      this.check();
    });
    this.api.facilities().subscribe((f) => {
      this.facilities.set(f);
      this.facilityId = f[0]?.facilityId ?? null;
      this.check();
    });
  }

  protected tone(ratio: number): '' | 'ok' | 'warn' | 'bad' {
    return ratio >= 0.9 ? 'bad' : ratio >= 0.8 ? 'warn' : 'ok';
  }

  protected searchAccounts(): void {
    this.chosen.set(null);
    if (this.accountSearch.trim().length < 2) { this.accountResults.set([]); return; }
    this.api.accounts(this.accountSearch.trim(), 1).subscribe((r) => this.accountResults.set(r.items));
  }

  protected choose(a: AccountListItem): void {
    this.chosen.set(a);
    this.accountSearch = a.companyName;
    this.accountResults.set([]);
  }

  protected check(): void {
    this.selectedService.set(this.catalog().find((s) => s.serviceId === this.serviceId) ?? null);
    if (!this.serviceId || !this.facilityId || !(this.quantity >= 1)) { this.capacity.set(null); return; }
    this.api.capacityCheck(this.facilityId, this.serviceId, this.quantity).subscribe({
      next: (c) => this.capacity.set(c),
      error: () => this.capacity.set(null),
    });
  }

  protected submit(): void {
    const account = this.accountId() ?? this.chosen()?.accountId ?? null;
    if (!account) { this.error.set(this.i18n.t('ord.pickAccount')); return; }
    if (!this.serviceId || !this.facilityId) return;

    this.busy.set(true);
    this.error.set('');
    this.api.createOrder({ accountId: account, serviceId: this.serviceId, facilityId: this.facilityId, quantity: this.quantity, notes: this.notes || null }).subscribe({
      next: () => { this.busy.set(false); this.created.emit(); this.closed.emit(); },
      error: (e) => { this.busy.set(false); this.error.set(errorMessage(e)); },
    });
  }
}
