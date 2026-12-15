import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { Ticket } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Badge } from '../shared/ui';

@Component({
  selector: 'app-portal-support',
  imports: [FormsModule, TPipe, Badge],
  template: `
    <div class="page-head"><div><h1>{{ 'nav.support' | t }}</h1><p>{{ 'sup.subtitle' | t }}</p></div></div>
    <div class="grid cols-main">
      <div class="card flush">
        <div class="card-head" style="padding: 1rem 1.25rem 0"><h2>{{ 'sup.myTickets' | t }}</h2></div>
        <div class="table-wrap">
          <table class="data">
            <thead><tr><th>#</th><th>{{ 'sup.subject' | t }}</th><th>{{ 'sup.category' | t }}</th><th>{{ 'common.status' | t }}</th><th>{{ 'inc.opened' | t }}</th></tr></thead>
            <tbody>
              @for (t of res.value() ?? []; track t.ticketId) {
                <tr><td class="mono">{{ t.ticketId }}</td><td dir="auto">{{ t.subject }}</td><td>{{ 'tcat.' + t.category | t }}</td><td><app-badge [value]="t.status" /></td><td class="small">{{ fmt.dateTime(t.createdAt) }}</td></tr>
              }
            </tbody>
          </table>
        </div>
        @if (res.loading()) { <p class="empty">{{ 'common.loading' | t }}</p> }
        @else if ((res.value()?.length ?? 0) === 0) { <p class="empty">{{ 'sup.none' | t }}</p> }
      </div>

      <div class="card">
        <h2>{{ 'sup.new' | t }}</h2>
        <div class="stack">
          <label class="field"><span>{{ 'sup.category' | t }}</span>
            <select name="cat" [(ngModel)]="form.category">@for (c of categories; track c) { <option [value]="c">{{ 'tcat.' + c | t }}</option> }</select></label>
          <label class="field"><span>{{ 'sup.subject' | t }}</span><input name="subject" [(ngModel)]="form.subject" maxlength="200" dir="auto" /></label>
          <label class="field"><span>{{ 'inc.description' | t }}</span><textarea name="desc" rows="4" [(ngModel)]="form.description" maxlength="2000" dir="auto"></textarea></label>
          @if (error()) { <div class="alert bad">{{ error() }}</div> }
          @if (notice()) { <div class="alert ok">{{ notice() }}</div> }
          <button class="btn btn-primary" type="button" (click)="submit()" [disabled]="busy()">{{ 'sup.submit' | t }}</button>
        </div>
      </div>
    </div>
  `,
})
export class PortalSupport {
  private readonly api = inject(Api);
  private readonly i18n = inject(I18n);
  protected readonly fmt = inject(Fmt);
  protected readonly res = new Resource<Ticket[]>();
  protected readonly categories = ['Billing', 'Connectivity', 'Speed', 'Service', 'Other'];
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly notice = signal('');
  protected form = { category: 'Connectivity', subject: '', description: '' };

  constructor() { this.load(); }
  private load(): void { this.res.load(this.api.portalTickets()); }

  protected submit(): void {
    this.busy.set(true);
    this.error.set('');
    this.notice.set('');
    this.api.portalCreateTicket({ category: this.form.category, subject: this.form.subject, description: this.form.description || null, subscriptionId: null }).subscribe({
      next: () => { this.busy.set(false); this.notice.set(this.i18n.t('sup.created')); this.form = { category: 'Connectivity', subject: '', description: '' }; this.load(); },
      error: (e) => { this.busy.set(false); this.error.set(errorMessage(e)); },
    });
  }
}
