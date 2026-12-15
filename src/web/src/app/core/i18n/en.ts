export const EN: Record<string, string> = {
  'app.tagline': 'Telecom operations platform',

  // navigation
  'nav.group.overview': 'Overview', 'nav.group.customers': 'Customers', 'nav.group.billing': 'Billing & revenue',
  'nav.group.noc': 'Network operations', 'nav.group.enterprise': 'Enterprise & data center', 'nav.group.portal': 'My account', 'nav.group.admin': 'Administration',
  'nav.dashboard': 'Executive dashboard', 'nav.customers': 'Customers', 'nav.billing': 'Billing overview', 'nav.invoices': 'Invoices',
  'nav.assurance': 'Revenue assurance', 'nav.simulator': 'Rating simulator', 'nav.nocOverview': 'NOC overview', 'nav.incidents': 'Incidents',
  'nav.capacity': 'Capacity overview', 'nav.accounts': 'Enterprise accounts', 'nav.orders': 'Service orders', 'nav.myServices': 'My services',
  'nav.myInvoices': 'My invoices', 'nav.support': 'Support', 'nav.plans': 'Plans & pricing', 'nav.audit': 'Activity log',

  // common
  'common.all': 'All', 'common.cancel': 'Cancel', 'common.close': 'Close', 'common.confirm': 'Confirm', 'common.create': 'Create',
  'common.language': 'Switch language', 'common.loading': 'Loading...', 'common.menu': 'Menu', 'common.next': 'Next', 'common.prev': 'Previous',
  'common.noResults': 'Nothing to show.', 'common.or': 'or', 'common.refresh': 'Refresh', 'common.search': 'Search',
  'common.showing': 'Showing {from}-{to} of {total}', 'common.signOut': 'Sign out', 'common.status': 'Status', 'common.type': 'Type', 'common.viewAll': 'View all',

  // gate
  'gate.initTitle': 'Preparing the platform', 'gate.initText': 'The database is being created. This only happens on the first start.',
  'gate.seedingTitle': 'Generating demo data', 'gate.seedingText': 'Millions of customers, usage records, invoices and incidents are being generated. The first start takes a few minutes.',
  'gate.failedTitle': 'The database could not be prepared', 'gate.unreachableTitle': 'Waiting for the server',
  'gate.unreachableText': 'The API is not reachable yet. This page retries automatically.',

  // login
  'login.title': 'Sign in', 'login.email': 'E-mail', 'login.password': 'Password', 'login.signIn': 'Sign in', 'login.signingIn': 'Signing in...',
  'login.failed': 'The e-mail or password is incorrect.', 'login.heroTitle': 'One platform for billing, the network and enterprise services.',
  'login.point1': 'Rate millions of usage records and catch revenue leakage.', 'login.point2': 'Dispatch network incidents against SLA clocks.',
  'login.point3': 'Sell data-center capacity with live capacity checks.', 'login.demoNote': 'Demo environment with synthetic data',
  'login.demoAccounts': 'Quick sign-in with a demo account', 'login.demoPassword': 'Password for all demo accounts',

  // executive dashboard
  'dash.title': 'Executive dashboard', 'dash.subtitle': 'Revenue, network and enterprise performance in one view.',
  'dash.customers': 'Customers', 'dash.activeSubs': 'Active subscriptions', 'dash.openTickets': 'Open support tickets', 'dash.sitesAtRisk': 'Sites degraded or offline',
  'dash.linesDown': 'Fiber lines down', 'dash.dcMrr': 'Data-center monthly revenue', 'dash.pendingOrders': 'Pending orders',
  'dash.lever.revenue': 'Revenue growth', 'dash.lever.cost': 'Cost reduction', 'dash.lever.experience': 'Customer & enterprise experience',
  'dash.revenueTrend': 'Billed vs. collected revenue', 'dash.billed': 'Billed', 'dash.collected': 'Collected', 'dash.billedLatest': 'Billed (latest period)',
  'dash.collectionRate': 'Collection rate', 'dash.overdue': 'Overdue amount', 'dash.invoices': 'invoices', 'dash.open': 'Open module',

  // customers
  'cust.title': 'Customers', 'cust.subtitle': 'Search, open and manage customers and their subscriptions.', 'cust.new': 'New customer',
  'cust.searchHint': 'Name, customer number or phone (starts with)', 'cust.segment': 'Segment', 'cust.governorate': 'Governorate', 'cust.no': 'Customer no.',
  'cust.name': 'Name', 'cust.phone': 'Phone', 'cust.email': 'E-mail', 'cust.subs': 'Subscriptions', 'cust.subscriptions': 'Subscriptions',
  'cust.addSub': 'Add subscription', 'cust.outstanding': 'Outstanding balance', 'cust.openTickets': 'Open tickets', 'cust.since': 'Customer since',
  'cust.serviceNo': 'Service number', 'cust.plan': 'Plan', 'cust.fee': 'Monthly fee', 'cust.wallet': 'Wallet balance', 'cust.changePlan': 'Change plan',
  'cust.topUp': 'Top up', 'cust.amount': 'Amount (EGP)', 'cust.suspend': 'Suspend', 'cust.reactivate': 'Reactivate', 'cust.terminate': 'Terminate',
  'cust.terminateConfirm': 'Terminate service {no}? This cannot be undone.', 'cust.recentInvoices': 'Recent invoices',
  'cust.planChanged': 'The plan was changed.', 'cust.subAdded': 'The subscription was added.', 'cust.statusChanged': 'The subscription status was updated.',
  'cust.topUpOk': 'The wallet was topped up.',

  // billing
  'bill.title': 'Billing overview', 'bill.subtitle': 'Postpaid billing cycles, collections and plan mix.', 'bill.runCycle': 'Run billing cycle',
  'bill.billed': 'Billed', 'bill.collected': 'Collected', 'bill.ofBilled': 'of billed', 'bill.overdue': 'Overdue', 'bill.arpu': 'ARPU (postpaid)',
  'bill.arpuHint': 'Average invoice, latest period', 'bill.invoicesIssued': 'Invoices issued', 'bill.planMix': 'Active subscriptions by plan',
  'bill.cycles': 'Billing runs', 'bill.runBy': 'Run by', 'bill.runAt': 'Started',
  'bill.runExplain': 'Rates every postpaid subscription for the selected closed month and issues the invoices. The work runs set-based inside SQL Server and is safe to repeat: months that were already billed are skipped.',
  'bill.runNow': 'Run now', 'bill.running': 'Running...', 'bill.runDone': 'Billing finished: {count} invoices, {total} in total.',
  'inv.title': 'Invoice', 'inv.subtitle': 'Search and collect invoices.', 'inv.no': 'Invoice no.', 'inv.searchHint': 'Invoice number (starts with)', 'inv.customer': 'Customer',
  'inv.service': 'Service', 'inv.period': 'Billing period', 'inv.due': 'Due date', 'inv.paidOn': 'Paid on', 'inv.item': 'Item', 'inv.qty': 'Quantity',
  'inv.unit': 'Unit price', 'inv.amount': 'Amount', 'inv.subtotal': 'Subtotal', 'inv.vat': 'VAT (14%)', 'inv.total': 'Total', 'inv.method': 'Payment method',
  'inv.pay': 'Pay {amount}', 'inv.paidOk': 'Payment received. Thank you.',

  // revenue assurance
  'ra.title': 'Revenue assurance', 'ra.subtitle': 'Finds money that was earned but not billed.', 'ra.latest': 'Latest period', 'ra.scan': 'Scan now',
  'ra.how': 'Three checks run against the usage records of the period: invoices that are lower than the usage justifies, eligible subscriptions without any invoice, and usage recorded after a subscription was terminated.',
  'ra.scanning': 'Scanning millions of usage records...', 'ra.recoverable': 'Recoverable revenue', 'ra.findings': 'findings', 'ra.clean': 'No leakage found for this period.',
  'ra.topFindings': 'Largest findings', 'ra.finding': 'Finding', 'ra.expected': 'Expected', 'ra.billed': 'Billed', 'ra.difference': 'Difference', 'ra.detail': 'Explanation',
  'ra.type.UnderBilled': 'Under-billed invoices', 'ra.type.UnbilledSubscription': 'Unbilled subscriptions', 'ra.type.UsageAfterTermination': 'Usage after termination',
  'ra.detail.UnderBilled': 'The overage on the invoice is lower than the recorded usage.',
  'ra.detail.UnbilledSubscription': 'No invoice exists for this active postpaid subscription.',
  'ra.detail.UsageAfterTermination': 'Usage continued after the termination date.',

  // simulator
  'sim.title': 'Rating simulator', 'sim.subtitle': 'See what a customer would pay for a given usage, using the same rules as the billing run.',
  'sim.input': 'Usage', 'sim.dataGb': 'Data used (GB)', 'sim.minutes': 'Voice minutes', 'sim.calculate': 'Calculate', 'sim.result': 'Charges',
  'sim.empty': 'Choose a plan and enter usage to see the bill.', 'sim.planInfo': 'Monthly fee {fee}. Includes {quota} of data and {minutes} minutes.',
  'sim.prepaidNote': 'Prepaid plans are charged from the wallet in real time; this shows the equivalent monthly charge.',

  // NOC
  'noc.title': 'Network operations', 'noc.subtitle': 'Live view of incidents, SLA clocks and network health.', 'noc.active': 'Active incidents', 'noc.critical': 'Critical',
  'noc.breached': 'SLA breached', 'noc.atRisk': 'At risk', 'noc.slaCompliance': 'SLA compliance', 'noc.last30': 'Last 30 days', 'noc.mttr': 'Mean time to repair',
  'noc.sitesDegraded': 'Sites degraded', 'noc.sitesOffline': 'Sites offline', 'noc.linesDown': 'Fiber lines down', 'noc.trend': 'Incidents, last 14 days',
  'noc.opened': 'Opened', 'noc.resolved': 'Resolved', 'noc.bySeverity': 'Active incidents by severity', 'noc.byGovernorate': 'Incidents by governorate',
  'noc.activeAnd30': 'Active / last 30 days',
  'inc.subtitle': 'Dispatch, track and resolve network incidents.', 'inc.new': 'New incident', 'inc.searchHint': 'Incident number or title', 'inc.scope': 'Show',
  'inc.scopeActive': 'Active incidents', 'inc.scopeAll': 'All incidents', 'inc.sla': 'SLA', 'inc.severity': 'Severity', 'inc.no': 'Incident', 'inc.titleCol': 'Title',
  'inc.team': 'Team', 'inc.opened': 'Opened', 'inc.left': '{time} left', 'inc.over': '{time} over', 'inc.site': 'Site', 'inc.category': 'Category',
  'inc.deadline': 'SLA deadline', 'inc.resolvedAt': 'Resolved', 'inc.affected': 'Affected customers', 'inc.dispatch': 'Dispatch', 'inc.autoAssign': 'Auto-assign the best team',
  'inc.pickTeam': 'Choose a team', 'inc.assign': 'Assign', 'inc.siteHint': 'Search a site by name or code', 'inc.pickSite': 'Please choose a site from the list.',
  'inc.description': 'Description', 'inc.to.InProgress': 'Start work', 'inc.to.Resolved': 'Mark resolved', 'inc.to.Closed': 'Close', 

  // enterprise
  'ent.title': 'Enterprise & data center', 'ent.subtitle': 'Capacity, recurring revenue and enterprise services.', 'ent.mrr': 'Monthly recurring revenue', 'ent.accounts': 'Enterprise accounts',
  'ent.pending': 'Pending orders', 'ent.expiring': 'Contracts expiring', 'ent.next90': 'Within 90 days', 'ent.capacityTitle': 'Data-center capacity', 'ent.racks': 'Racks',
  'ent.power': 'Power', 'ent.byCategory': 'Monthly revenue by service category',
  'ent.cat.Colocation': 'Colocation', 'ent.cat.Compute': 'Compute', 'ent.cat.Storage': 'Storage', 'ent.cat.Connectivity': 'Connectivity', 'ent.cat.Security': 'Security',
  'acc.subtitle': 'Corporate customers that use data-center and connectivity services.', 'acc.searchHint': 'Company or industry (starts with)', 'acc.company': 'Company',
  'acc.industry': 'Industry', 'acc.manager': 'Account manager', 'acc.contractStart': 'Contract start', 'acc.contractEnd': 'Contract end', 'acc.orders': 'Orders', 'acc.mrr': 'Monthly revenue',
  'ord.subtitle': 'Requests are provisioned only when the facility has enough racks and power.', 'ord.new': 'New service order', 'ord.account': 'Account',
  'ord.searchAccount': 'Type at least 2 letters of the company name', 'ord.selected': 'Selected', 'ord.pickAccount': 'Please choose an account.', 'ord.service': 'Service',
  'ord.facility': 'Facility', 'ord.quantity': 'Quantity', 'ord.monthly': 'Monthly charge', 'ord.notes': 'Notes', 'ord.capacityCheck': 'Capacity check', 'ord.fits': 'Fits',
  'ord.noFit': 'Does not fit', 'ord.afterOrder': 'Facility utilization if this order is provisioned', 'ord.submit': 'Place order', 'ord.provision': 'Provision',

  // portal
  'portal.welcome': 'Welcome, {name}', 'portal.customerNo': 'Customer no.', 'portal.overdue': 'overdue', 'portal.myServices': 'My services', 'portal.dataUsed': 'Data used this month',
  'portal.minutesUsed': 'Minutes used this month', 'portal.estimate': 'Estimated bill this month', 'portal.payments': 'Recent payments', 'portal.invoicesSubtitle': 'All your invoices. Open one to see the details or pay it.',
  'sup.subtitle': 'Tell us about a problem and follow your requests.', 'sup.myTickets': 'My tickets', 'sup.new': 'New request', 'sup.subject': 'Subject', 'sup.category': 'Category',
  'sup.submit': 'Send request', 'sup.created': 'Your request was sent. We will get back to you.', 'sup.none': 'You have no support requests yet.',

  // admin
  'plan.subtitle': 'Plans drive billing: monthly fee, included usage and overage rates.', 'plan.new': 'New plan', 'plan.code': 'Code', 'plan.nameEn': 'Name (English)',
  'plan.nameAr': 'Name (Arabic)', 'plan.serviceType': 'Service type', 'plan.paymentType': 'Payment type', 'plan.quota': 'Included data', 'plan.quotaMb': 'Included data (MB)',
  'plan.minutes': 'Included minutes', 'plan.rateMb': 'Overage per MB (EGP)', 'plan.rateMin': 'Overage per minute (EGP)', 'plan.created': 'The plan was created.',
  'audit.subtitle': 'Who changed what. Every write action in the system is recorded here.', 'audit.when': 'When', 'audit.user': 'User', 'audit.action': 'Action', 'audit.entity': 'Entity',
  'audit.details': 'Details', 'audit.empty': 'No activity recorded yet.',

  // units
  'unit.gb': 'GB', 'unit.mb': 'MB', 'unit.h': 'h', 'unit.m': 'm', 'unit.d': 'd', 'unit.min': 'min',

  // value families
  'v.Active': 'Active', 'v.Suspended': 'Suspended', 'v.Closed': 'Closed', 'v.Terminated': 'Terminated', 'v.Paid': 'Paid', 'v.Issued': 'Issued', 'v.Overdue': 'Overdue',
  'v.Online': 'Online', 'v.Degraded': 'Degraded', 'v.Offline': 'Offline', 'v.Up': 'Up', 'v.Down': 'Down', 'v.Provisioned': 'Provisioned', 'v.Requested': 'Requested',
  'v.Cancelled': 'Cancelled', 'v.Resolved': 'Resolved', 'v.Open': 'Open', 'v.Assigned': 'Assigned', 'v.InProgress': 'In progress', 'v.Healthy': 'Healthy',
  'v.Warning': 'Warning', 'v.Critical': 'Critical', 'v.Met': 'SLA met', 'v.OnTrack': 'On track', 'v.AtRisk': 'At risk', 'v.Breached': 'Breached',
  'sev.1': 'Critical', 'sev.2': 'Major', 'sev.3': 'Minor',
  'role.Admin': 'Administrator', 'role.Billing': 'Billing team', 'role.Noc': 'Network operations', 'role.Enterprise': 'Enterprise team', 'role.Customer': 'Customer',
  'seg.Residential': 'Residential', 'seg.SME': 'Small & medium business', 'seg.Corporate': 'Corporate',
  'svc.Fiber': 'Fiber', 'svc.DSL': 'DSL', 'svc.Voice': 'Landline', 'svc.Mobile': 'Mobile',
  'pay.Prepaid': 'Prepaid', 'pay.Postpaid': 'Postpaid', 'pt.Invoice': 'Invoice payment', 'pt.TopUp': 'Top-up',
  'method.Card': 'Card', 'method.Fawry': 'Fawry', 'method.Wallet': 'Wallet', 'method.Cash': 'Cash', 'method.Bank': 'Bank transfer',
  'line.MonthlyFee': 'Monthly plan fee', 'line.DataOverage': 'Extra data usage', 'line.VoiceOverage': 'Extra voice minutes',
  'cat.FiberCut': 'Fiber cut', 'cat.PowerFailure': 'Power failure', 'cat.EquipmentFault': 'Equipment fault', 'cat.Congestion': 'Link congestion', 'cat.Maintenance': 'Planned maintenance',
  'tcat.Billing': 'Billing', 'tcat.Connectivity': 'Connectivity', 'tcat.Speed': 'Speed', 'tcat.Service': 'Service', 'tcat.Other': 'Other',
  'ind.Banking': 'Banking', 'ind.Healthcare': 'Healthcare', 'ind.Retail': 'Retail', 'ind.Logistics': 'Logistics', 'ind.Manufacturing': 'Manufacturing', 'ind.Education': 'Education', 'ind.Government': 'Government',
};
