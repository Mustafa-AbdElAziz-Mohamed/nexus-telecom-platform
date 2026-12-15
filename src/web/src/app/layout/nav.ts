import { Role } from '../core/models';

export interface NavItem { path: string; key: string; icon: string; roles: Role[]; exact: boolean; }
export interface NavGroup { key: string; items: NavItem[]; }

const BACK_OFFICE: Role[] = ['Admin'];

/** Sidebar structure. Each item is shown only to the roles listed (the API enforces the same rules). */
export const NAV: NavGroup[] = [
  { key: 'nav.group.overview', items: [
    { path: '/dashboard', key: 'nav.dashboard', icon: 'grid', roles: BACK_OFFICE, exact: true },
  ] },
  { key: 'nav.group.customers', items: [
    { path: '/customers', key: 'nav.customers', icon: 'users', roles: ['Admin', 'Billing'], exact: false },
  ] },
  { key: 'nav.group.billing', items: [
    { path: '/billing', key: 'nav.billing', icon: 'card', roles: ['Admin', 'Billing'], exact: true },
    { path: '/billing/invoices', key: 'nav.invoices', icon: 'receipt', roles: ['Admin', 'Billing'], exact: false },
    { path: '/billing/assurance', key: 'nav.assurance', icon: 'shield', roles: ['Admin', 'Billing'], exact: true },
    { path: '/billing/simulator', key: 'nav.simulator', icon: 'calc', roles: ['Admin', 'Billing'], exact: true },
  ] },
  { key: 'nav.group.noc', items: [
    { path: '/noc', key: 'nav.nocOverview', icon: 'radio', roles: ['Admin', 'Noc'], exact: true },
    { path: '/noc/incidents', key: 'nav.incidents', icon: 'alert', roles: ['Admin', 'Noc'], exact: true },
  ] },
  { key: 'nav.group.enterprise', items: [
    { path: '/enterprise', key: 'nav.capacity', icon: 'server', roles: ['Admin', 'Enterprise'], exact: true },
    { path: '/enterprise/accounts', key: 'nav.accounts', icon: 'building', roles: ['Admin', 'Enterprise'], exact: false },
    { path: '/enterprise/orders', key: 'nav.orders', icon: 'package', roles: ['Admin', 'Enterprise'], exact: true },
  ] },
  { key: 'nav.group.portal', items: [
    { path: '/portal', key: 'nav.myServices', icon: 'user', roles: ['Customer'], exact: true },
    { path: '/portal/invoices', key: 'nav.myInvoices', icon: 'receipt', roles: ['Customer'], exact: true },
    { path: '/portal/support', key: 'nav.support', icon: 'life', roles: ['Customer'], exact: true },
  ] },
  { key: 'nav.group.admin', items: [
    { path: '/admin/plans', key: 'nav.plans', icon: 'tag', roles: BACK_OFFICE, exact: true },
    { path: '/admin/audit', key: 'nav.audit', icon: 'list', roles: BACK_OFFICE, exact: true },
  ] },
];
