import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { Auth } from './core/auth.service';
import { authGuard, roleGuard } from './core/http';
import { Role } from './core/models';

const ADMIN: Role[] = ['Admin'];
const BILLING: Role[] = ['Admin', 'Billing'];
const NOC: Role[] = ['Admin', 'Noc'];
const ENTERPRISE: Role[] = ['Admin', 'Enterprise'];
const CUSTOMER: Role[] = ['Customer'];

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./features/login').then((m) => m.Login) },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./layout/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: () => inject(Auth).homeUrl() },

      { path: 'dashboard', canActivate: [roleGuard], data: { roles: ADMIN }, loadComponent: () => import('./features/dashboard').then((m) => m.Dashboard) },

      { path: 'customers', canActivate: [roleGuard], data: { roles: BILLING }, loadComponent: () => import('./features/customers').then((m) => m.Customers) },
      { path: 'customers/:id', canActivate: [roleGuard], data: { roles: BILLING }, loadComponent: () => import('./features/customer-detail').then((m) => m.CustomerDetailPage) },

      { path: 'billing', canActivate: [roleGuard], data: { roles: BILLING }, loadComponent: () => import('./features/billing-overview').then((m) => m.BillingOverview) },
      { path: 'billing/invoices', canActivate: [roleGuard], data: { roles: BILLING }, loadComponent: () => import('./features/invoices').then((m) => m.Invoices) },
      { path: 'billing/assurance', canActivate: [roleGuard], data: { roles: BILLING }, loadComponent: () => import('./features/revenue-assurance').then((m) => m.RevenueAssurancePage) },
      { path: 'billing/simulator', canActivate: [roleGuard], data: { roles: BILLING }, loadComponent: () => import('./features/simulator').then((m) => m.Simulator) },

      { path: 'noc', canActivate: [roleGuard], data: { roles: NOC }, loadComponent: () => import('./features/noc-overview').then((m) => m.NocOverview) },
      { path: 'noc/incidents', canActivate: [roleGuard], data: { roles: NOC }, loadComponent: () => import('./features/incidents').then((m) => m.Incidents) },

      { path: 'enterprise', canActivate: [roleGuard], data: { roles: ENTERPRISE }, loadComponent: () => import('./features/enterprise-overview').then((m) => m.EnterpriseOverview) },
      { path: 'enterprise/accounts', canActivate: [roleGuard], data: { roles: ENTERPRISE }, loadComponent: () => import('./features/accounts').then((m) => m.Accounts) },
      { path: 'enterprise/accounts/:id', canActivate: [roleGuard], data: { roles: ENTERPRISE }, loadComponent: () => import('./features/account-detail').then((m) => m.AccountDetailPage) },
      { path: 'enterprise/orders', canActivate: [roleGuard], data: { roles: ENTERPRISE }, loadComponent: () => import('./features/orders').then((m) => m.Orders) },

      { path: 'portal', canActivate: [roleGuard], data: { roles: CUSTOMER }, loadComponent: () => import('./features/portal-home').then((m) => m.PortalHome) },
      { path: 'portal/invoices', canActivate: [roleGuard], data: { roles: CUSTOMER }, loadComponent: () => import('./features/portal-invoices').then((m) => m.PortalInvoices) },
      { path: 'portal/support', canActivate: [roleGuard], data: { roles: CUSTOMER }, loadComponent: () => import('./features/portal-support').then((m) => m.PortalSupport) },

      { path: 'admin/plans', canActivate: [roleGuard], data: { roles: ADMIN }, loadComponent: () => import('./features/plans').then((m) => m.PlansPage) },
      { path: 'admin/audit', canActivate: [roleGuard], data: { roles: ADMIN }, loadComponent: () => import('./features/audit').then((m) => m.AuditPage) },
    ],
  },
  { path: '**', redirectTo: '' },
];
