import { signal } from '@angular/core';
import { Observable } from 'rxjs';
import { errorMessage } from './errors';

/** Small loading/error/value holder so pages stay short. */
export class Resource<T> {
  readonly value = signal<T | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  load(source: Observable<T>, onDone?: (value: T) => void): void {
    this.loading.set(true);
    this.error.set('');
    source.subscribe({
      next: (v) => { this.value.set(v); this.loading.set(false); onDone?.(v); },
      error: (e) => { this.error.set(errorMessage(e)); this.loading.set(false); },
    });
  }
}
