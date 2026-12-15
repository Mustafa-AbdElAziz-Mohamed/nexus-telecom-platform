import { Injectable, inject } from '@angular/core';
import { I18n } from './i18n.service';

/** Number, money and date formatting that follows the active language. Date-only values are shown in UTC so they never shift a day. */
@Injectable({ providedIn: 'root' })
export class Fmt {
  private readonly i18n = inject(I18n);
  private readonly cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();

  money(value: number | null | undefined): string {
    return this.number(`c`, { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 }).format(value ?? 0);
  }

  moneyShort(value: number | null | undefined): string {
    return this.number('cs', { style: 'currency', currency: 'EGP', notation: 'compact', maximumFractionDigits: 1 }).format(value ?? 0);
  }

  num(value: number | null | undefined, digits = 0): string {
    return this.number(`n${digits}`, { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(value ?? 0);
  }

  compact(value: number | null | undefined): string {
    return this.number('cn', { notation: 'compact', maximumFractionDigits: 1 }).format(value ?? 0);
  }

  /** 0.874 -> 87.4% */
  pct(ratio: number | null | undefined, digits = 1): string {
    return this.number(`p${digits}`, { style: 'percent', maximumFractionDigits: digits, minimumFractionDigits: digits }).format(ratio ?? 0);
  }

  /** Megabytes shown as GB above 1,000 MB. */
  data(mb: number | null | undefined): string {
    const value = mb ?? 0;
    return value >= 1000 ? `${this.num(value / 1000, 1)} ${this.i18n.t('unit.gb')}` : `${this.num(value, 0)} ${this.i18n.t('unit.mb')}`;
  }

  /** Minutes as "2h 15m". */
  duration(minutes: number | null | undefined): string {
    const total = Math.round(Math.abs(minutes ?? 0));
    const h = Math.floor(total / 60);
    const m = total % 60;
    const hu = this.i18n.t('unit.h');
    const mu = this.i18n.t('unit.m');
    if (h === 0) return `${m}${mu}`;
    if (h >= 48) return `${Math.floor(h / 24)}${this.i18n.t('unit.d')} ${h % 24}${hu}`;
    return m === 0 ? `${h}${hu}` : `${h}${hu} ${m}${mu}`;
  }

  date(value: string | Date | null | undefined): string {
    if (!value) return '-';
    return this.dateFormat('d', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(value));
  }

  month(value: string | Date | null | undefined): string {
    if (!value) return '-';
    return this.dateFormat('m', { year: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(value));
  }

  monthShort(value: string | Date | null | undefined): string {
    if (!value) return '-';
    return this.dateFormat('ms', { month: 'short', timeZone: 'UTC' }).format(new Date(value));
  }

  dayShort(value: string | Date | null | undefined): string {
    if (!value) return '-';
    return this.dateFormat('ds', { day: 'numeric', month: 'short' }).format(new Date(value));
  }

  /** Timestamps are UTC in the API and shown in the viewer's local time. */
  dateTime(value: string | Date | null | undefined): string {
    if (!value) return '-';
    return this.dateFormat('dt', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
  }

  private number(key: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
    const id = `${this.i18n.locale()}|${key}`;
    let f = this.cache.get(id) as Intl.NumberFormat | undefined;
    if (!f) { f = new Intl.NumberFormat(this.i18n.locale(), options); this.cache.set(id, f); }
    return f;
  }

  private dateFormat(key: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
    const id = `${this.i18n.locale()}|${key}`;
    let f = this.cache.get(id) as Intl.DateTimeFormat | undefined;
    if (!f) { f = new Intl.DateTimeFormat(this.i18n.locale(), options); this.cache.set(id, f); }
    return f;
  }
}
