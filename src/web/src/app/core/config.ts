/**
 * Shows one-click demo sign-in buttons on the login page.
 * Turn this off (false) before exposing the app with real data.
 */
export const SHOW_DEMO_ACCOUNTS = true;
export const DEMO_PASSWORD = 'Nexus@2026';
export const DEMO_ACCOUNTS = [
  { email: 'admin@nexus.demo', role: 'Admin' },
  { email: 'billing@nexus.demo', role: 'Billing' },
  { email: 'noc@nexus.demo', role: 'Noc' },
  { email: 'enterprise@nexus.demo', role: 'Enterprise' },
  { email: 'customer@nexus.demo', role: 'Customer' },
] as const;
