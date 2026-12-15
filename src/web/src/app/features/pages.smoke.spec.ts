import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { I18n } from '../core/i18n.service';
import { Dashboard } from './dashboard';
import { Incidents } from './incidents';
import { PortalHome } from './portal-home';

const billing = {
  latestPeriod: '2026-10-01T00:00:00Z', billedLatest: 120000, collectedLatest: 90000, collectionRate: 0.75, overdueAmount: 5000,
  overdueInvoices: 12, arpu: 410, invoices: 300,
  trend: [{ periodStart: '2026-09-01T00:00:00Z', invoices: 290, billed: 110000, collected: 100000 }, { periodStart: '2026-10-01T00:00:00Z', invoices: 300, billed: 120000, collected: 90000 }],
  planMix: [{ planCode: 'FTTH-200', nameEn: 'Fiber 200', nameAr: 'فايبر 200', subscriptions: 100 }],
};
const noc = {
  activeIncidents: 40, critical: 3, breached: 2, atRisk: 5, mttrMinutes: 190, slaCompliance30d: 0.91, sitesDegraded: 4, sitesOffline: 1, fiberLinesDown: 2,
  byGovernorate: [{ governorateId: 1, nameEn: 'Cairo', nameAr: 'القاهرة', active: 5, last30Days: 40 }],
  bySeverity: [{ severity: 1, active: 3 }, { severity: 2, active: 10 }, { severity: 3, active: 27 }],
  trend: [{ day: '2026-11-20T00:00:00Z', opened: 12, resolved: 10 }],
};
const enterprise = {
  accounts: 400, monthlyRecurringRevenue: 5_000_000, pendingOrders: 7, contractsExpiring90Days: 12,
  facilities: [{ facilityId: 1, code: 'DC-CAI-01', name: 'Cairo Core', governorateId: 1, tier: 'Tier III', totalRacks: 100, totalPowerKw: 700, usedRacks: 62, usedPowerKw: 430, rackUtilization: 0.62, powerUtilization: 0.61, health: 'Healthy' }],
  revenueByCategory: [{ category: 'Colocation', amount: 3_000_000 }],
};

function setup() {
  localStorage.clear();
  TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  TestBed.inject(I18n).lang.set('en');
  return TestBed.inject(HttpTestingController);
}

describe('page smoke tests', () => {
  let http: HttpTestingController;
  beforeEach(() => { http = setup(); });

  it('executive dashboard renders all three levers', async () => {
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    http.expectOne('/api/dashboard/executive').flush({ totalCustomers: 250000, activeSubscriptions: 320000, openTickets: 900, billing, noc, enterprise });
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Revenue growth');
    expect(text).toContain('Cost reduction');
    expect(text).toContain('250,000');
  });

  it('incident list shows SLA state and remaining time', async () => {
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(Incidents);
    fixture.detectChanges();
    http.match((r) => r.url === '/api/governorates' || r.url === '/api/plans').forEach((r) => r.flush([]));
    const req = http.expectOne((r) => r.url === '/api/noc/incidents');
    expect(req.request.params.get('activeOnly')).toBe('true');
    req.flush({
      items: [{
        incidentId: 1, incidentNo: 'INC-1', title: 'Fiber cut at Cairo Cabinet 7', description: null, category: 'FiberCut', severity: 1, status: 'Open',
        siteId: 1, siteName: 'Cairo Cabinet 7', governorateId: 1, teamId: null, teamName: null, openedAt: '2026-11-24T08:00:00Z', assignedAt: null,
        resolvedAt: null, slaDeadline: '2026-11-24T12:00:00Z', slaMinutes: 240, slaState: 'AtRisk', minutesRemaining: 45, affectedCustomers: 900,
      }],
      total: 1, page: 1, pageSize: 20,
    });
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('INC-1');
    expect(text).toContain('At risk');
    expect(text).toContain('45m left');
  });

  it('customer portal shows usage and an estimate for a postpaid line', async () => {
    const fixture = TestBed.createComponent(PortalHome);
    fixture.detectChanges();
    http.match((r) => r.url === '/api/governorates' || r.url === '/api/plans').forEach((r) => r.flush([]));
    http.expectOne('/api/portal/overview').flush({
      customerNo: 'C00000001', fullName: 'أحمد حسن', segment: 'Residential', phone: '01012345678', governorateId: 1,
      subscriptions: [{
        subscription: { subscriptionId: 1, serviceNumber: 'FTTH000000001', serviceType: 'Fiber', status: 'Active', activatedAt: '2024-01-01T00:00:00Z', terminatedAt: null, planId: 2, planCode: 'FTTH-200', planNameEn: 'Fiber 200', planNameAr: 'فايبر 200', paymentType: 'Postpaid', monthlyFee: 480, walletBalance: 0 },
        quotaMb: 160000, includedMinutes: 0, usedDataMb: 180000, usedVoiceMinutes: 0, estimatedBill: 558.6,
      }],
      outstandingAmount: 1117.2, overdueInvoices: 2, openTickets: 0, recentInvoices: [], recentPayments: [],
    });
    await fixture.whenStable();
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Welcome, أحمد حسن');
    expect(text).toContain('Fiber 200');
    expect(text).toContain('180.0 GB / 160.0 GB');
    expect(text).toContain('558.60');
  });
});
