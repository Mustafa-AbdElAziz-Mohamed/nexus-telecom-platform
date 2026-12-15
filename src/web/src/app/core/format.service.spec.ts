import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { Fmt } from './format.service';
import { I18n } from './i18n.service';

describe('Fmt', () => {
  let fmt: Fmt;
  let i18n: I18n;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    fmt = TestBed.inject(Fmt);
    i18n = TestBed.inject(I18n);
    i18n.lang.set('en');
  });

  it('formats money in Egyptian pounds', () => {
    expect(fmt.money(1234.5)).toContain('1,234.50');
    expect(fmt.money(null)).toContain('0.00');
  });

  it('formats percentages from a ratio', () => {
    expect(fmt.pct(0.874)).toBe('87.4%');
  });

  it('shows data in MB below 1,000 and GB above', () => {
    expect(fmt.data(512)).toBe('512 MB');
    expect(fmt.data(160000)).toBe('160.0 GB');
  });

  it('formats durations', () => {
    expect(fmt.duration(45)).toBe('45m');
    expect(fmt.duration(135)).toBe('2h 15m');
    expect(fmt.duration(120)).toBe('2h');
    expect(fmt.duration(60 * 50)).toBe('2d 2h');
  });

  it('shows date-only values in UTC so they never shift a day', () => {
    expect(fmt.date('2026-10-01T00:00:00Z')).toContain('Oct');
    expect(fmt.date('2026-10-01T00:00:00Z')).toContain('1');
    expect(fmt.date(null)).toBe('-');
  });

  it('keeps Latin digits in Arabic', () => {
    i18n.lang.set('ar');
    expect(fmt.num(1234)).toMatch(/1.?234/);
  });
});
