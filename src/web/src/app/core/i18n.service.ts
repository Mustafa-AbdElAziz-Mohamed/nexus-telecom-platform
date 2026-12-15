import { Injectable, computed, effect, signal } from '@angular/core';
import { AR } from './i18n/ar';
import { EN } from './i18n/en';

export type Lang = 'en' | 'ar';
const LANG_KEY = 'nexus.lang';

/** Arabic / English with automatic RTL. Language is remembered in the browser. */
@Injectable({ providedIn: 'root' })
export class I18n {
  readonly lang = signal<Lang>(this.initialLang());
  readonly dir = computed<'rtl' | 'ltr'>(() => (this.lang() === 'ar' ? 'rtl' : 'ltr'));
  readonly locale = computed(() => (this.lang() === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US'));

  constructor() {
    effect(() => {
      const lang = this.lang();
      document.documentElement.lang = lang;
      document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
      try { localStorage.setItem(LANG_KEY, lang); } catch { /* storage may be unavailable */ }
    });
  }

  toggle(): void {
    this.lang.set(this.lang() === 'ar' ? 'en' : 'ar');
  }

  /** Looks a key up in the active language, falls back to English and finally to the key itself. */
  t(key: string, params?: Record<string, string | number>): string {
    const dictionary = this.lang() === 'ar' ? AR : EN;
    let text = dictionary[key] ?? EN[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) text = text.replaceAll(`{${name}}`, String(value));
    }
    return text;
  }

  /** Picks the English or Arabic name of an object that carries both. */
  name(item: { nameEn: string; nameAr: string } | null | undefined): string {
    if (!item) return '';
    return this.lang() === 'ar' ? item.nameAr : item.nameEn;
  }

  private initialLang(): Lang {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      if (saved === 'ar' || saved === 'en') return saved;
    } catch { /* ignore */ }
    return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('ar') ? 'ar' : 'en';
  }
}
