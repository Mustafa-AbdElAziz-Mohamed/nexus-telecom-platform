import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import * as M from './models';

type Query = Record<string, string | number | boolean | null | undefined>;

function toParams(query: Query = {}): HttpParams {
  let params = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== null && value !== undefined && value !== '') params = params.set(key, String(value));
  }
  return params;
}

/** Every call to the Nexus API lives here, typed against models.ts. */
@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  // ---- system and lookups
  systemStatus() { return this.http.get<M.SystemStatus>('/api/system/status'); }
  login(email: string, password: string) { return this.http.post<M.LoginResponse>('/api/auth/login', { email, password }); }
  governorates() { return this.http.get<M.Governorate[]>('/api/governorates'); }
  plans() { return this.http.get<M.Plan[]>('/api/plans'); }
  createPlan(body: M.CreatePlanRequest) { return this.http.post<M.Plan>('/api/plans', body); }
  audit(page: number) { return this.http.get<M.Paged<M.AuditEntry>>('/api/audit', { params: toParams({ page, pageSize: 30 }) }); }
  executive() { return this.http.get<M.ExecutiveDashboard>('/api/dashboard/executive'); }

  // ---- CRM
  customers(q: Query) { return this.http.get<M.Paged<M.CustomerListItem>>('/api/customers', { params: toParams(q) }); }
  customer(id: number) { return this.http.get<M.CustomerDetail>(`/api/customers/${id}`); }
  createCustomer(body: M.CreateCustomerRequest) { return this.http.post<M.CustomerDetail>('/api/customers', body); }
  createSubscription(customerId: number, planId: number) { return this.http.post<M.Subscription>('/api/subscriptions', { customerId, planId }); }
  changePlan(subscriptionId: number, planId: number) { return this.http.put<M.Subscription>(`/api/subscriptions/${subscriptionId}/plan`, { planId }); }
  changeSubscriptionStatus(subscriptionId: number, status: string) { return this.http.put<M.Subscription>(`/api/subscriptions/${subscriptionId}/status`, { status }); }

  // ---- billing
  billingDashboard() { return this.http.get<M.BillingDashboard>('/api/billing/dashboard'); }
  invoices(q: Query) { return this.http.get<M.Paged<M.InvoiceListItem>>('/api/billing/invoices', { params: toParams(q) }); }
  invoice(id: number) { return this.http.get<M.InvoiceDetail>(`/api/billing/invoices/${id}`); }
  payInvoice(id: number, method: string) { return this.http.post<M.InvoiceDetail>(`/api/billing/invoices/${id}/pay`, { method }); }
  topUp(subscriptionId: number, amount: number, method: string) { return this.http.post<M.Payment>('/api/billing/topups', { subscriptionId, amount, method }); }
  runCycle(periodStart: string) { return this.http.post<M.BillingRun>('/api/billing/cycles', { periodStart }); }
  cycles() { return this.http.get<M.BillingRun[]>('/api/billing/cycles'); }
  simulate(planId: number, dataMb: number, voiceMinutes: number) { return this.http.post<M.RatingSimulation>('/api/billing/rating/simulate', { planId, dataMb, voiceMinutes }); }
  revenueAssurance(period: string | null, top = 100) { return this.http.get<M.RevenueAssurance>('/api/billing/revenue-assurance', { params: toParams({ period, top }) }); }

  // ---- NOC
  nocDashboard() { return this.http.get<M.NocDashboard>('/api/noc/dashboard'); }
  incidents(q: Query) { return this.http.get<M.Paged<M.Incident>>('/api/noc/incidents', { params: toParams(q) }); }
  incident(id: number) { return this.http.get<M.Incident>(`/api/noc/incidents/${id}`); }
  createIncident(body: M.CreateIncidentRequest) { return this.http.post<M.Incident>('/api/noc/incidents', body); }
  assignIncident(id: number, teamId: number | null) { return this.http.post<M.Incident>(`/api/noc/incidents/${id}/assign`, { teamId }); }
  incidentStatus(id: number, status: string) { return this.http.post<M.Incident>(`/api/noc/incidents/${id}/status`, { status }); }
  sites(search: string, governorateId: number | null) { return this.http.get<M.Site[]>('/api/noc/sites', { params: toParams({ search, governorateId }) }); }
  teams(governorateId: number | null, skill: string | null) { return this.http.get<M.Team[]>('/api/noc/teams', { params: toParams({ governorateId, skill }) }); }

  // ---- enterprise
  enterpriseDashboard() { return this.http.get<M.EnterpriseDashboard>('/api/enterprise/dashboard'); }
  facilities() { return this.http.get<M.Facility[]>('/api/enterprise/facilities'); }
  catalog() { return this.http.get<M.CatalogItem[]>('/api/enterprise/catalog'); }
  accounts(search: string, page: number) { return this.http.get<M.Paged<M.AccountListItem>>('/api/enterprise/accounts', { params: toParams({ search, page }) }); }
  account(id: number) { return this.http.get<M.AccountDetail>(`/api/enterprise/accounts/${id}`); }
  orders(q: Query) { return this.http.get<M.Paged<M.Order>>('/api/enterprise/orders', { params: toParams(q) }); }
  capacityCheck(facilityId: number, serviceId: number, quantity: number) {
    return this.http.get<M.CapacityCheck>('/api/enterprise/capacity-check', { params: toParams({ facilityId, serviceId, quantity }) });
  }
  createOrder(body: M.CreateOrderRequest) { return this.http.post<M.Order>('/api/enterprise/orders', body); }
  provisionOrder(id: number) { return this.http.post<M.Order>(`/api/enterprise/orders/${id}/provision`, {}); }
  cancelOrder(id: number) { return this.http.post<M.Order>(`/api/enterprise/orders/${id}/cancel`, {}); }

  // ---- customer portal
  portalOverview() { return this.http.get<M.PortalOverview>('/api/portal/overview'); }
  portalInvoices(page: number) { return this.http.get<M.Paged<M.InvoiceListItem>>('/api/portal/invoices', { params: toParams({ page }) }); }
  portalInvoice(id: number) { return this.http.get<M.InvoiceDetail>(`/api/portal/invoices/${id}`); }
  portalPay(id: number, method: string) { return this.http.post<M.InvoiceDetail>(`/api/portal/invoices/${id}/pay`, { method }); }
  portalTopUp(subscriptionId: number, amount: number, method: string) { return this.http.post<M.Payment>('/api/portal/topups', { subscriptionId, amount, method }); }
  portalTickets() { return this.http.get<M.Ticket[]>('/api/portal/tickets'); }
  portalCreateTicket(body: M.CreateTicketRequest): Observable<M.Ticket> { return this.http.post<M.Ticket>('/api/portal/tickets', body); }
}
