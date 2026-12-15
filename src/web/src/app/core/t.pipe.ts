import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18n } from './i18n.service';

/** {{ 'nav.dashboard' | t }}. Impure on purpose: it re-reads the language signal so the UI switches instantly. */
@Pipe({ name: 't', pure: false })
export class TPipe implements PipeTransform {
  private readonly i18n = inject(I18n);

  transform(key: string | null | undefined, params?: Record<string, string | number>): string {
    return key ? this.i18n.t(key, params) : '';
  }
}
