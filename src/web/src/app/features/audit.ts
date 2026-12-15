import { Component, inject } from '@angular/core';
import { Api } from '../core/api.service';
import { Fmt } from '../core/format.service';
import { AuditEntry, Paged } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Pager } from '../shared/ui';

@Component({
  selector: 'app-audit',
  imports: [TPipe, Pager],
  template: `
    <div class="page-head"><div><h1>{{ 'nav.audit' | t }}</h1><p>{{ 'audit.subtitle' | t }}</p></div></div>
    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }
    <div class="card flush">
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>{{ 'audit.when' | t }}</th><th>{{ 'audit.user' | t }}</th><th>{{ 'audit.action' | t }}</th><th>{{ 'audit.entity' | t }}</th><th>{{ 'audit.details' | t }}</th></tr></thead>
          <tbody>
            @for (a of data()?.items ?? []; track a.auditId) {
              <tr><td class="small nowrap">{{ fmt.dateTime(a.createdAt) }}</td><td class="small">{{ a.userEmail ?? '-' }}</td><td><span class="badge info">{{ a.action }}</span></td><td class="small">{{ a.entity }} <span class="mono muted">{{ a.entityId }}</span></td><td class="small muted">{{ a.details }}</td></tr>
            }
          </tbody>
        </table>
      </div>
      @if (res.loading()) { <p class="empty">{{ 'common.loading' | t }}</p> }
      @else if ((data()?.items?.length ?? 0) === 0) { <p class="empty">{{ 'audit.empty' | t }}</p> }
      @if (data(); as d) { <app-pager [page]="d.page" [pageSize]="d.pageSize" [total]="d.total" (pageChange)="go($event)" /> }
    </div>
  `,
})
export class AuditPage {
  private readonly api = inject(Api);
  protected readonly fmt = inject(Fmt);
  protected readonly res = new Resource<Paged<AuditEntry>>();
  protected readonly data = this.res.value;
  private page = 1;

  constructor() { this.load(); }
  protected go(page: number): void { this.page = page; this.load(); }
  private load(): void { this.res.load(this.api.audit(this.page)); }
}
