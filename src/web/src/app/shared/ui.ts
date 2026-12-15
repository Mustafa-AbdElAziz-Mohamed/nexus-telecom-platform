import { Component, computed, inject, input, output } from '@angular/core';
import { Fmt } from '../core/format.service';
import { TPipe } from '../core/t.pipe';

const TONE: Record<string, string> = {
  Active: 'ok', Paid: 'ok', Online: 'ok', Up: 'ok', Provisioned: 'ok', Resolved: 'ok', Closed: 'ok', Healthy: 'ok', Met: 'ok', OnTrack: 'ok', Ready: 'ok',
  Issued: 'info', Requested: 'info', InProgress: 'info', Assigned: 'info', Open: 'warn',
  AtRisk: 'warn', Warning: 'warn', Degraded: 'warn', Suspended: 'warn',
  Overdue: 'bad', Breached: 'bad', Critical: 'bad', Down: 'bad', Offline: 'bad', Terminated: 'bad', Cancelled: 'bad',
};

/** Status pill. The label comes from the "v.<Value>" translation key. */
@Component({
  selector: 'app-badge',
  imports: [TPipe],
  template: `<span class="badge" [class]="tone()">{{ 'v.' + value() | t }}</span>`,
})
export class Badge {
  readonly value = input.required<string>();
  protected readonly tone = computed(() => `badge ${TONE[this.value()] ?? ''}`.trim());
}

@Component({
  selector: 'app-severity',
  imports: [TPipe],
  template: `<span [class]="'badge ' + tone()">{{ 'sev.' + level() | t }}</span>`,
})
export class Severity {
  readonly level = input.required<number>();
  protected readonly tone = computed(() => (this.level() === 1 ? 'bad' : this.level() === 2 ? 'warn' : ''));
}

@Component({
  selector: 'app-kpi',
  template: `
    <div class="kpi" [class]="tone()">
      <span class="label">{{ label() }}</span>
      <strong class="value">{{ value() }}</strong>
      @if (hint()) { <span class="hint">{{ hint() }}</span> }
    </div>`,
  styles: [`
    .kpi { background: var(--panel); border: 1px solid var(--line); border-radius: var(--radius); padding: 0.95rem 1.1rem;
           box-shadow: var(--shadow); border-inline-start: 4px solid var(--ink-3); display: flex; flex-direction: column; gap: 0.15rem; height: 100%; }
    .kpi.ok { border-inline-start-color: var(--ok); }
    .kpi.warn { border-inline-start-color: var(--accent); }
    .kpi.bad { border-inline-start-color: var(--bad); }
    .label { font-size: 0.78rem; font-weight: 600; color: var(--muted); }
    .value { font-size: 1.55rem; font-weight: 700; letter-spacing: -0.02em; line-height: 1.2; }
    .hint { font-size: 0.8rem; color: var(--muted); }
  `],
})
export class Kpi {
  readonly label = input.required<string>();
  readonly value = input.required<string>();
  readonly hint = input<string>('');
  readonly tone = input<'' | 'ok' | 'warn' | 'bad'>('');
}

@Component({
  selector: 'app-pager',
  imports: [TPipe],
  template: `
    @if (total() > 0) {
      <div class="pager">
        <span class="muted small">{{ 'common.showing' | t: { from: from(), to: to(), total: totalText() } }}</span>
        <span class="row">
          <button class="btn btn-sm" type="button" [disabled]="page() <= 1" (click)="pageChange.emit(page() - 1)">{{ 'common.prev' | t }}</button>
          <span class="small muted">{{ page() }} / {{ pages() }}</span>
          <button class="btn btn-sm" type="button" [disabled]="page() >= pages()" (click)="pageChange.emit(page() + 1)">{{ 'common.next' | t }}</button>
        </span>
      </div>
    }`,
})
export class Pager {
  private readonly fmt = inject(Fmt);
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  protected readonly from = computed(() => (this.page() - 1) * this.pageSize() + 1);
  protected readonly to = computed(() => Math.min(this.total(), this.page() * this.pageSize()));
  protected readonly totalText = computed(() => this.fmt.num(this.total()));
}

/** Horizontal meter: value is a ratio (0..1, may exceed 1). */
@Component({
  selector: 'app-meter',
  template: `
    <div class="meter" role="meter" [attr.aria-valuenow]="percent()" aria-valuemin="0" aria-valuemax="100">
      <div class="fill" [class]="tone()" [style.width.%]="width()"></div>
    </div>`,
  styles: [`
    .meter { height: 8px; background: var(--line-2); border-radius: 99px; overflow: hidden; }
    .fill { height: 100%; border-radius: 99px; background: var(--link); transition: width 0.3s; }
    .fill.ok { background: var(--ok); } .fill.warn { background: var(--accent); } .fill.bad { background: var(--bad); }
  `],
})
export class Meter {
  readonly value = input.required<number>();
  readonly tone = input<'' | 'ok' | 'warn' | 'bad'>('');
  protected readonly percent = computed(() => Math.round(this.value() * 100));
  protected readonly width = computed(() => Math.max(0, Math.min(100, this.value() * 100)));
}

export interface ChartPoint { label: string; a: number; b?: number; }

/** Small dependency-free SVG bar chart with one or two series. */
@Component({
  selector: 'app-bar-chart',
  template: `
    <svg [attr.viewBox]="'0 0 ' + w + ' ' + h" class="chart" role="img" [attr.aria-label]="ariaLabel()" preserveAspectRatio="xMidYMid meet">
      @for (g of grid(); track g.y) {
        <line [attr.x1]="padX" [attr.x2]="w - padX" [attr.y1]="g.y" [attr.y2]="g.y" class="grid" />
      }
      @for (bar of bars(); track bar.label) {
        <rect [attr.x]="bar.ax" [attr.y]="bar.ay" [attr.width]="bar.bw" [attr.height]="bar.ah" rx="3" class="a" />
        @if (bar.bh > 0) { <rect [attr.x]="bar.bx" [attr.y]="bar.by" [attr.width]="bar.bw" [attr.height]="bar.bh" rx="3" class="b" /> }
        <text [attr.x]="bar.cx" [attr.y]="h - 8" text-anchor="middle" class="axis">{{ bar.label }}</text>
        @if (showValues()) { <text [attr.x]="bar.ax + bar.bw / 2" [attr.y]="bar.ay - 5" text-anchor="middle" class="val">{{ bar.aText }}</text> }
      }
    </svg>
    @if (bLabel()) {
      <div class="legend"><span><i class="a"></i>{{ aLabel() }}</span><span><i class="b"></i>{{ bLabel() }}</span></div>
    }`,
  styles: [`
    :host { display: block; }
    .chart { width: 100%; height: auto; display: block; }
    .grid { stroke: var(--line-2); stroke-width: 1; }
    .a { fill: var(--ink-3); } .b { fill: var(--accent); }
    .axis { font-size: 11px; fill: var(--muted); }
    .val { font-size: 10.5px; fill: var(--text); font-weight: 600; }
    .legend { display: flex; gap: 1rem; font-size: 0.8rem; color: var(--muted); margin-top: 0.4rem; }
    .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-inline-end: 0.35rem; }
    .legend i.a { background: var(--ink-3); } .legend i.b { background: var(--accent); }
  `],
})
export class BarChart {
  readonly points = input.required<ChartPoint[]>();
  readonly aLabel = input<string>('');
  readonly bLabel = input<string>('');
  readonly showValues = input<boolean>(false);
  readonly formatter = input<(n: number) => string>((n) => String(n));
  readonly ariaLabel = input<string>('Chart');

  protected readonly w = 560;
  protected readonly h = 220;
  protected readonly padX = 12;
  private readonly top = 20;
  private readonly bottom = 28;

  protected readonly grid = computed(() => {
    const innerH = this.h - this.top - this.bottom;
    return [0, 0.25, 0.5, 0.75, 1].map((r) => ({ y: this.top + innerH * (1 - r) }));
  });

  protected readonly bars = computed(() => {
    const pts = this.points();
    if (pts.length === 0) return [];
    const max = Math.max(1, ...pts.map((p) => Math.max(p.a, p.b ?? 0)));
    const innerW = this.w - this.padX * 2;
    const innerH = this.h - this.top - this.bottom;
    const slot = innerW / pts.length;
    const two = pts.some((p) => p.b !== undefined);
    const bw = Math.min(40, (slot * (two ? 0.8 : 0.55)) / (two ? 2 : 1));
    const fmt = this.formatter();

    return pts.map((p, i) => {
      const cx = this.padX + slot * i + slot / 2;
      const ah = (p.a / max) * innerH;
      const bh = ((p.b ?? 0) / max) * innerH;
      const ax = two ? cx - bw - 1 : cx - bw / 2;
      const bx = cx + 1;
      return {
        label: p.label, cx, bw,
        ax, ay: this.top + innerH - ah, ah,
        bx, by: this.top + innerH - bh, bh,
        aText: fmt(p.a),
      };
    });
  });
}
