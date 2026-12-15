import { Injectable, inject, signal } from '@angular/core';
import { Api } from './api.service';
import { I18n } from './i18n.service';
import { Governorate, Plan } from './models';

/** Governorates and plans are small and shared by many pages, so they are loaded once. */
@Injectable({ providedIn: 'root' })
export class Lookups {
  private readonly api = inject(Api);
  private readonly i18n = inject(I18n);

  readonly governorates = signal<Governorate[]>([]);
  readonly plans = signal<Plan[]>([]);
  private requested = false;

  ensure(): void {
    if (this.requested) return;
    this.requested = true;
    this.api.governorates().subscribe({ next: (g) => this.governorates.set(g), error: () => (this.requested = false) });
    this.api.plans().subscribe({ next: (p) => this.plans.set(p), error: () => (this.requested = false) });
  }

  reloadPlans(): void {
    this.api.plans().subscribe((p) => this.plans.set(p));
  }

  govName(id: number | null | undefined): string {
    const g = this.governorates().find((x) => x.governorateId === id);
    return g ? this.i18n.name(g) : '';
  }

  planName(plan: Plan): string {
    return this.i18n.name(plan);
  }
}
