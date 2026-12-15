// Types mirror the API contracts in Nexus.Application/Contracts (camelCase JSON).

export type Role = 'Admin' | 'Billing' | 'Noc' | 'Enterprise' | 'Customer';

export interface UserInfo { userId: number; email: string; fullName: string; role: Role; customerId: number | null; }
export interface LoginResponse { token: string; expiresAt: string; user: UserInfo; }
export interface SystemStatus { state: 'initializing' | 'seeding' | 'ready' | 'failed'; detail: string | null; }
export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number; }

export interface Governorate { governorateId: number; nameEn: string; nameAr: string; }
export interface AuditEntry { auditId: number; userEmail: string | null; action: string; entity: string; entityId: string | null; details: string | null; createdAt: string; }

export interface Plan {
  planId: number; code: string; nameEn: string; nameAr: string; serviceType: string; paymentType: string;
  monthlyFee: number; quotaMb: number; includedMinutes: number; overageRatePerMb: number;
  overageRatePerMinute: number; speedMbps: number | null; isActive: boolean;
}
export interface CreatePlanRequest {
  code: string; nameEn: string; nameAr: string; serviceType: string; paymentType: string; monthlyFee: number;
  quotaMb: number; includedMinutes: number; overageRatePerMb: number; overageRatePerMinute: number; speedMbps: number | null;
}

// ---- CRM
export interface CustomerListItem {
  customerId: number; customerNo: string; fullName: string; segment: string; phone: string | null;
  governorateId: number; status: string; subscriptionCount: number;
}
export interface Subscription {
  subscriptionId: number; serviceNumber: string; serviceType: string; status: string; activatedAt: string;
  terminatedAt: string | null; planId: number; planCode: string; planNameEn: string; planNameAr: string;
  paymentType: string; monthlyFee: number; walletBalance: number;
}
export interface CustomerDetail {
  customerId: number; customerNo: string; fullName: string; segment: string; email: string | null; phone: string | null;
  governorateId: number; status: string; createdAt: string; subscriptions: Subscription[];
  recentInvoices: InvoiceListItem[]; openTickets: number; outstandingAmount: number;
}
export interface CreateCustomerRequest { fullName: string; segment: string; email: string | null; phone: string | null; governorateId: number; }

// ---- Billing
export interface InvoiceListItem {
  invoiceId: number; invoiceNo: string; customerId: number; customerName: string; subscriptionId: number;
  periodStart: string; issueDate: string; dueDate: string; total: number; paidAmount: number; status: string;
}
export interface InvoiceLine { lineType: string; description: string; quantity: number; unitPrice: number; amount: number; }
export interface InvoiceDetail {
  invoiceId: number; invoiceNo: string; customerId: number; customerName: string; subscriptionId: number; serviceNumber: string;
  periodStart: string; periodEnd: string; issueDate: string; dueDate: string; subtotal: number; vatAmount: number;
  total: number; paidAmount: number; outstanding: number; status: string; paidAt: string | null; lines: InvoiceLine[];
}
export interface Payment { paymentId: number; paymentType: string; method: string; amount: number; paidAt: string; invoiceId: number | null; }
export interface BillingRun { runId: number; periodStart: string; startedAt: string; finishedAt: string | null; invoicesCreated: number; totalAmount: number; runBy: string; }
export interface RatingSimulation {
  planCode: string; paymentType: string; monthlyFee: number; dataOverageMb: number; voiceOverageMinutes: number;
  dataOverageAmount: number; voiceOverageAmount: number; subtotal: number; vat: number; total: number;
}
export interface MonthlyRevenuePoint { periodStart: string; invoices: number; billed: number; collected: number; }
export interface PlanMixItem { planCode: string; nameEn: string; nameAr: string; subscriptions: number; }
export interface BillingDashboard {
  latestPeriod: string | null; billedLatest: number; collectedLatest: number; collectionRate: number;
  overdueAmount: number; overdueInvoices: number; arpu: number; invoices: number;
  trend: MonthlyRevenuePoint[]; planMix: PlanMixItem[];
}
export interface RaFinding {
  findingType: string; subscriptionId: number; customerId: number; invoiceId: number | null;
  expectedAmount: number; billedAmount: number; difference: number; detail: string;
}
export interface RaSummaryItem { findingType: string; count: number; amount: number; }
export interface RevenueAssurance { periodStart: string; summary: RaSummaryItem[]; totalRecoverable: number; findings: RaFinding[]; }

// ---- NOC
export interface Incident {
  incidentId: number; incidentNo: string; title: string; description: string | null; category: string; severity: number;
  status: string; siteId: number; siteName: string; governorateId: number; teamId: number | null; teamName: string | null;
  openedAt: string; assignedAt: string | null; resolvedAt: string | null; slaDeadline: string; slaMinutes: number;
  slaState: 'OnTrack' | 'AtRisk' | 'Breached' | 'Met'; minutesRemaining: number; affectedCustomers: number;
}
export interface Site { siteId: number; code: string; name: string; siteType: string; governorateId: number; status: string; }
export interface Team { teamId: number; name: string; governorateId: number; skill: string; isAvailable: boolean; activeIncidents: number; }
export interface GovernorateIncidentCount { governorateId: number; nameEn: string; nameAr: string; active: number; last30Days: number; }
export interface NocDashboard {
  activeIncidents: number; critical: number; breached: number; atRisk: number; mttrMinutes: number; slaCompliance30d: number;
  sitesDegraded: number; sitesOffline: number; fiberLinesDown: number;
  byGovernorate: GovernorateIncidentCount[]; bySeverity: { severity: number; active: number }[];
  trend: { day: string; opened: number; resolved: number }[];
}
export interface CreateIncidentRequest { siteId: number; title: string; description: string | null; category: string; severity: number; autoAssign: boolean; }

// ---- Enterprise
export interface Facility {
  facilityId: number; code: string; name: string; governorateId: number; tier: string; totalRacks: number; totalPowerKw: number;
  usedRacks: number; usedPowerKw: number; rackUtilization: number; powerUtilization: number; health: 'Healthy' | 'Warning' | 'Critical';
}
export interface EnterpriseDashboard {
  accounts: number; monthlyRecurringRevenue: number; pendingOrders: number; contractsExpiring90Days: number;
  facilities: Facility[]; revenueByCategory: { category: string; amount: number }[];
}
export interface AccountListItem {
  accountId: number; customerId: number; companyName: string; industry: string; accountManager: string;
  contractEnd: string; provisionedOrders: number; monthlyRecurring: number;
}
export interface Order {
  orderId: number; accountId: number; companyName: string; serviceId: number; serviceCode: string; serviceNameEn: string;
  serviceNameAr: string; category: string; unit: string; facilityId: number; facilityName: string; quantity: number;
  status: string; requestedAt: string; provisionedAt: string | null; monthlyCharge: number;
  racksRequired: number; powerRequiredKw: number; notes: string | null;
}
export interface AccountDetail {
  accountId: number; customerId: number; companyName: string; industry: string; accountManager: string;
  contractStart: string; contractEnd: string; monthlyRecurring: number; orders: Order[];
}
export interface CatalogItem {
  serviceId: number; code: string; nameEn: string; nameAr: string; category: string; unit: string;
  monthlyUnitPrice: number; racksPerUnit: number; powerKwPerUnit: number;
}
export interface CapacityCheck { allowed: boolean; reason: string | null; racksAfter: number; powerAfterKw: number; rackUtilizationAfter: number; powerUtilizationAfter: number; }
export interface CreateOrderRequest { accountId: number; serviceId: number; facilityId: number; quantity: number; notes: string | null; }

// ---- Portal
export interface PortalSubscription {
  subscription: Subscription; quotaMb: number; includedMinutes: number; usedDataMb: number; usedVoiceMinutes: number; estimatedBill: number;
}
export interface PortalOverview {
  customerNo: string; fullName: string; segment: string; phone: string | null; governorateId: number;
  subscriptions: PortalSubscription[]; outstandingAmount: number; overdueInvoices: number; openTickets: number;
  recentInvoices: InvoiceListItem[]; recentPayments: Payment[];
}
export interface Ticket { ticketId: number; category: string; subject: string; description: string | null; status: string; priority: string; createdAt: string; resolvedAt: string | null; }
export interface CreateTicketRequest { category: string; subject: string; description: string | null; subscriptionId: number | null; }

export interface ExecutiveDashboard {
  totalCustomers: number; activeSubscriptions: number; openTickets: number;
  billing: BillingDashboard; noc: NocDashboard; enterprise: EnterpriseDashboard;
}
