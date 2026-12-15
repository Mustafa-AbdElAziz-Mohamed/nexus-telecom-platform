import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { AR } from './i18n/ar';
import { EN } from './i18n/en';
import { I18n } from './i18n.service';

describe('I18n', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('translates keys and falls back to the key itself', () => {
    const i18n = TestBed.inject(I18n);
    i18n.lang.set('en');
    expect(i18n.t('common.search')).toBe('Search');
    expect(i18n.t('does.not.exist')).toBe('does.not.exist');
  });

  it('replaces {placeholders}', () => {
    const i18n = TestBed.inject(I18n);
    i18n.lang.set('en');
    expect(i18n.t('portal.welcome', { name: 'Sara' })).toBe('Welcome, Sara');
  });

  it('switches to Arabic and exposes rtl direction', () => {
    const i18n = TestBed.inject(I18n);
    i18n.lang.set('ar');
    expect(i18n.dir()).toBe('rtl');
    expect(i18n.t('common.search')).toBe('بحث');
    i18n.toggle();
    expect(i18n.lang()).toBe('en');
    expect(i18n.dir()).toBe('ltr');
  });

  it('picks the right bilingual name', () => {
    const i18n = TestBed.inject(I18n);
    const plan = { nameEn: 'Fiber 200', nameAr: 'فايبر 200' };
    i18n.lang.set('en');
    expect(i18n.name(plan)).toBe('Fiber 200');
    i18n.lang.set('ar');
    expect(i18n.name(plan)).toBe('فايبر 200');
  });
});

describe('dictionaries', () => {
  it('have exactly the same keys in English and Arabic', () => {
    expect(Object.keys(AR).sort()).toEqual(Object.keys(EN).sort());
  });

  it('keep the same {placeholders} in both languages', () => {
    const placeholders = (text: string) => (text.match(/\{[a-zA-Z]+\}/g) ?? []).sort();
    for (const key of Object.keys(EN)) {
      expect(placeholders(AR[key]), key).toEqual(placeholders(EN[key]));
    }
  });
});
