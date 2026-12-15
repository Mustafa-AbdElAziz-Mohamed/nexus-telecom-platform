import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Api } from '../core/api.service';
import { errorMessage } from '../core/errors';
import { Fmt } from '../core/format.service';
import { I18n } from '../core/i18n.service';
import { Lookups } from '../core/lookups.service';
import { Incident, Paged, Site, Team } from '../core/models';
import { Resource } from '../core/resource';
import { TPipe } from '../core/t.pipe';
import { Icon } from '../shared/icon';
import { Badge, Pager, Severity } from '../shared/ui';

/** Next status buttons for an incident, in line with Nexus.Domain.Logic.IncidentWorkflow. */
const NEXT: Record<string, string[]> = { Assigned: ['InProgress'], InProgress: ['Resolved'], Resolved: ['Closed', 'InProgress'] };

@Component({
  selector: 'app-incidents',
  imports: [FormsModule, TPipe, Icon, Badge, Severity, Pager],
  template: `
    <div class="page-head">
      <div><h1>{{ 'nav.incidents' | t }}</h1><p>{{ 'inc.subtitle' | t }}</p></div>
      <button class="btn btn-primary" type="button" (click)="openNew()"><app-icon name="plus" /> {{ 'inc.new' | t }}</button>
    </div>

    <form class="toolbar" (ngSubmit)="search()">
      <label class="field grow"><span>{{ 'common.search' | t }}</span><input name="q" [(ngModel)]="q" [placeholder]="'inc.searchHint' | t" /></label>
      <label class="field"><span>{{ 'inc.scope' | t }}</span>
        <select name="scope" [(ngModel)]="scope" (ngModelChange)="search()">
          <option value="active">{{ 'inc.scopeActive' | t }}</option><option value="all">{{ 'inc.scopeAll' | t }}</option></select></label>
      <label class="field"><span>{{ 'inc.sla' | t }}</span>
        <select name="sla" [(ngModel)]="sla" (ngModelChange)="search()">
          <option value="">{{ 'common.all' | t }}</option>
          @for (s of slaStates; track s) { <option [value]="s">{{ 'v.' + s | t }}</option> }</select></label>
      <label class="field"><span>{{ 'inc.severity' | t }}</span>
        <select name="sev" [(ngModel)]="severity" (ngModelChange)="search()">
          <option [ngValue]="null">{{ 'common.all' | t }}</option>
          @for (s of [1, 2, 3]; track s) { <option [ngValue]="s">{{ 'sev.' + s | t }}</option> }</select></label>
      <label class="field"><span>{{ 'cust.governorate' | t }}</span>
        <select name="gov" [(ngModel)]="governorateId" (ngModelChange)="search()">
          <option [ngValue]="null">{{ 'common.all' | t }}</option>
          @for (g of lookups.governorates(); track g.governorateId) { <option [ngValue]="g.governorateId">{{ i18n.name(g) }}</option> }</select></label>
      <button class="btn" type="submit"><app-icon name="search" /> {{ 'common.search' | t }}</button>
    </form>

    @if (res.error()) { <div class="alert bad">{{ res.error() }}</div> }

    <div class="card flush">
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>{{ 'inc.no' | t }}</th><th>{{ 'inc.titleCol' | t }}</th><th>{{ 'inc.severity' | t }}</th><th>{{ 'common.status' | t }}</th><th>{{ 'inc.team' | t }}</th><th>{{ 'inc.sla' | t }}</th><th>{{ 'inc.opened' | t }}</th></tr></thead>
          <tbody>
            @for (i of data()?.items ?? []; track i.incidentId) {
              <tr class="clickable" (click)="open(i.incidentId)" tabindex="0" (keydown.enter)="open(i.incidentId)">
                <td class="mono">{{ i.incidentNo }}</td>
                <td><div>{{ i.title }}</div><div class="small muted">{{ 'cat.' + i.category | t }} &middot; {{ lookups.govName(i.governorateId) }}</div></td>
                <td><app-severity [level]="i.severity" /></td>
                <td><app-badge [value]="i.status" /></td>
                <td class="small">{{ i.teamName ?? '-' }}</td>
                <td><app-badge [value]="i.slaState" />
                  @if (!i.resolvedAt) { <div class="small muted">{{ i.minutesRemaining >= 0 ? ('inc.left' | t: { time: fmt.duration(i.minutesRemaining) }) : ('inc.over' | t: { time: fmt.duration(i.minutesRemaining) }) }}</div> }</td>
                <td class="small">{{ fmt.dateTime(i.openedAt) }}</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      @if (res.loading()) { <p class="empty">{{ 'common.loading' | t }}</p> }
      @else if ((data()?.items?.length ?? 0) === 0) { <p class="empty">{{ 'common.noResults' | t }}</p> }
      @if (data(); as d) { <app-pager [page]="d.page" [pageSize]="d.pageSize" [total]="d.total" (pageChange)="go($event)" /> }
    </div>

    @if (detail(); as inc) {
      <div class="backdrop" (click)="detail.set(null)">
        <div class="modal wide" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head">
            <h2><span class="mono">{{ inc.incidentNo }}</span> <app-severity [level]="inc.severity" /></h2>
            <button class="btn btn-ghost btn-sm" type="button" (click)="detail.set(null)" [attr.aria-label]="'common.close' | t"><app-icon name="x" /></button>
          </div>
          <div class="modal-body stack">
            <h3>{{ inc.title }}</h3>
            @if (inc.description) { <p class="muted">{{ inc.description }}</p> }
            <dl class="facts">
              <dt>{{ 'common.status' | t }}</dt><dd><app-badge [value]="inc.status" /></dd>
              <dt>{{ 'inc.site' | t }}</dt><dd>{{ inc.siteName }} &middot; {{ lookups.govName(inc.governorateId) }}</dd>
              <dt>{{ 'inc.category' | t }}</dt><dd>{{ 'cat.' + inc.category | t }}</dd>
              <dt>{{ 'inc.team' | t }}</dt><dd>{{ inc.teamName ?? '-' }}</dd>
              <dt>{{ 'inc.opened' | t }}</dt><dd>{{ fmt.dateTime(inc.openedAt) }}</dd>
              <dt>{{ 'inc.deadline' | t }}</dt><dd>{{ fmt.dateTime(inc.slaDeadline) }} ({{ fmt.duration(inc.slaMinutes) }})</dd>
              <dt>{{ 'inc.sla' | t }}</dt><dd><app-badge [value]="inc.slaState" /></dd>
              @if (inc.resolvedAt) { <dt>{{ 'inc.resolvedAt' | t }}</dt><dd>{{ fmt.dateTime(inc.resolvedAt) }}</dd> }
              <dt>{{ 'inc.affected' | t }}</dt><dd>{{ fmt.num(inc.affectedCustomers) }}</dd>
            </dl>

            @if (canAssign(inc)) {
              <div class="card">
                <h2>{{ 'inc.dispatch' | t }}</h2>
                <div class="row">
                  <button class="btn btn-accent" type="button" (click)="assign(inc, null)" [disabled]="busy()">{{ 'inc.autoAssign' | t }}</button>
                  <span class="muted small">{{ 'common.or' | t }}</span>
                  <select [(ngModel)]="teamId" name="team" style="max-width: 280px">
                    <option [ngValue]="null">{{ 'inc.pickTeam' | t }}</option>
                    @for (t of teams(); track t.teamId) { <option [ngValue]="t.teamId" [disabled]="!t.isAvailable">{{ t.name }} ({{ t.activeIncidents }})</option> }
                  </select>
                  <button class="btn" type="button" (click)="assign(inc, teamId)" [disabled]="busy() || teamId === null">{{ 'inc.assign' | t }}</button>
                </div>
              </div>
            }
            @if (actionError()) { <div class="alert bad">{{ actionError() }}</div> }
          </div>
          @if (nextStatuses(inc).length > 0) {
            <div class="modal-foot">
              @for (s of nextStatuses(inc); track s) {
                <button class="btn btn-primary" type="button" (click)="setStatus(inc, s)" [disabled]="busy()">{{ 'inc.to.' + s | t }}</button>
              }
            </div>
          }
        </div>
      </div>
    }

    @if (creating()) {
      <div class="backdrop" (click)="creating.set(false)">
        <div class="modal" role="dialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="modal-head"><h2>{{ 'inc.new' | t }}</h2>
            <button class="btn btn-ghost btn-sm" type="button" (click)="creating.set(false)" [attr.aria-label]="'common.close' | t"><app-icon name="x" /></button></div>
          <div class="modal-body stack">
            <div class="field">
              <span>{{ 'inc.site' | t }}</span>
              <input name="siteSearch" [(ngModel)]="siteSearch" (input)="searchSites()" [placeholder]="'inc.siteHint' | t" />
              @if (siteResults().length > 0 && !chosenSite()) {
                <div class="card flush" style="max-height: 170px; overflow: auto">
                  @for (s of siteResults(); track s.siteId) {
                    <button type="button" class="btn btn-ghost" style="width: 100%; justify-content: flex-start" (click)="chooseSite(s)">{{ s.name }}</button>
                  }
                </div>
              }
            </div>
            <div class="form-grid">
              <label class="field wide"><span>{{ 'inc.titleCol' | t }}</span><input name="t" [(ngModel)]="form.title" maxlength="200" /></label>
              <label class="field"><span>{{ 'inc.category' | t }}</span>
                <select name="c" [(ngModel)]="form.category">@for (c of categories; track c) { <option [value]="c">{{ 'cat.' + c | t }}</option> }</select></label>
              <label class="field"><span>{{ 'inc.severity' | t }}</span>
                <select name="s" [(ngModel)]="form.severity">@for (s of [1, 2, 3]; track s) { <option [ngValue]="s">{{ 'sev.' + s | t }}</option> }</select></label>
              <label class="field wide"><span>{{ 'inc.description' | t }}</span><textarea name="d" rows="3" [(ngModel)]="form.description"></textarea></label>
              <label class="row wide"><input type="checkbox" name="auto" [(ngModel)]="form.autoAssign" style="width: auto; min-height: 0" /> {{ 'inc.autoAssign' | t }}</label>
            </div>
            @if (formError()) { <div class="alert bad">{{ formError() }}</div> }
          </div>
          <div class="modal-foot">
            <button class="btn" type="button" (click)="creating.set(false)">{{ 'common.cancel' | t }}</button>
            <button class="btn btn-primary" type="button" (click)="create()" [disabled]="busy()">{{ 'common.create' | t }}</button>
          </div>
        </div>
      </div>
    }
  `,
})
export class Incidents {
  private readonly api = inject(Api);
  protected readonly lookups = inject(Lookups);
  protected readonly i18n = inject(I18n);
  protected readonly fmt = inject(Fmt);

  protected readonly res = new Resource<Paged<Incident>>();
  protected readonly data = this.res.value;
  protected readonly slaStates = ['OnTrack', 'AtRisk', 'Breached'];
  protected readonly categories = ['FiberCut', 'PowerFailure', 'EquipmentFault', 'Congestion', 'Maintenance'];

  protected q = '';
  protected scope: 'active' | 'all' = 'active';
  protected sla = '';
  protected severity: number | null = null;
  protected governorateId: number | null = null;
  private page = 1;

  protected readonly detail = signal<Incident | null>(null);
  protected readonly teams = signal<Team[]>([]);
  protected teamId: number | null = null;
  protected readonly busy = signal(false);
  protected readonly actionError = signal('');

  protected readonly creating = signal(false);
  protected readonly siteResults = signal<Site[]>([]);
  protected readonly chosenSite = signal<Site | null>(null);
  protected readonly formError = signal('');
  protected siteSearch = '';
  protected form = { title: '', category: 'FiberCut', severity: 2, description: '', autoAssign: true };

  constructor() {
    this.lookups.ensure();
    this.load();
  }

  protected search(): void { this.page = 1; this.load(); }
  protected go(page: number): void { this.page = page; this.load(); }

  protected load(): void {
    this.res.load(this.api.incidents({
      activeOnly: this.scope === 'active', slaState: this.sla, severity: this.severity,
      governorateId: this.governorateId, search: this.q, page: this.page, pageSize: 20,
    }));
  }

  protected open(id: number): void {
    this.actionError.set('');
    this.teamId = null;
    this.api.incident(id).subscribe((i) => {
      this.detail.set(i);
      this.api.teams(i.governorateId, null).subscribe((t) => this.teams.set(t));
    });
  }

  protected canAssign(i: Incident): boolean { return i.status === 'Open' || i.status === 'Assigned' || i.status === 'InProgress'; }
  protected nextStatuses(i: Incident): string[] { return NEXT[i.status] ?? []; }

  private applyResult(i: Incident): void {
    this.busy.set(false);
    this.detail.set(i);
    this.load();
  }

  protected assign(i: Incident, teamId: number | null): void {
    this.busy.set(true);
    this.actionError.set('');
    this.api.assignIncident(i.incidentId, teamId).subscribe({
      next: (r) => this.applyResult(r),
      error: (e) => { this.busy.set(false); this.actionError.set(errorMessage(e)); },
    });
  }

  protected setStatus(i: Incident, status: string): void {
    this.busy.set(true);
    this.actionError.set('');
    this.api.incidentStatus(i.incidentId, status).subscribe({
      next: (r) => this.applyResult(r),
      error: (e) => { this.busy.set(false); this.actionError.set(errorMessage(e)); },
    });
  }

  protected openNew(): void {
    this.form = { title: '', category: 'FiberCut', severity: 2, description: '', autoAssign: true };
    this.siteSearch = '';
    this.chosenSite.set(null);
    this.siteResults.set([]);
    this.formError.set('');
    this.creating.set(true);
  }

  protected searchSites(): void {
    this.chosenSite.set(null);
    if (this.siteSearch.trim().length < 2) { this.siteResults.set([]); return; }
    this.api.sites(this.siteSearch.trim(), null).subscribe((s) => this.siteResults.set(s));
  }

  protected chooseSite(s: Site): void {
    this.chosenSite.set(s);
    this.siteSearch = s.name;
    this.siteResults.set([]);
  }

  protected create(): void {
    const site = this.chosenSite();
    if (!site) { this.formError.set(this.i18n.t('inc.pickSite')); return; }
    this.busy.set(true);
    this.formError.set('');
    this.api.createIncident({ siteId: site.siteId, title: this.form.title, description: this.form.description || null, category: this.form.category, severity: this.form.severity, autoAssign: this.form.autoAssign }).subscribe({
      next: (i) => { this.busy.set(false); this.creating.set(false); this.scope = 'active'; this.load(); this.open(i.incidentId); },
      error: (e) => { this.busy.set(false); this.formError.set(errorMessage(e)); },
    });
  }
}
