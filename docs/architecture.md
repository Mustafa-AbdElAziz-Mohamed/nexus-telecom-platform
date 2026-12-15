# Architecture

## System context

```mermaid
flowchart LR
  subgraph Users
    A[Admin] --- B[Billing team] --- C[NOC engineers] --- D[Enterprise team] --- E[Customers]
  end
  Users -->|HTTPS| W[Angular web app<br/>AR / EN, RTL]
  W -->|/api JSON + JWT| API[ASP.NET Core 10 API]
  API -->|EF Core + ADO.NET| DB[(SQL Server 2022)]
  API -.->|future| OSS[Mediation / OSS / inventory]
```

## Layers (API)

| Project | Responsibility | Depends on |
|---|---|---|
| `Nexus.Domain` | Entities and pure business rules: `RatingEngine`, `SlaCalculator`, `TeamSelector`, `CapacityPlanner`, `SubscriptionRules`, `IncidentWorkflow`. No frameworks. | nothing |
| `Nexus.Application` | Contracts (DTOs), service interfaces, `Result<T>`, PBKDF2 `PasswordHasher`. | Domain |
| `Nexus.Infrastructure` | EF Core `DbContext`, the services that implement the interfaces, DI registration. Billing and revenue assurance call SQL Server directly. | Application, Domain |
| `Nexus.Api` | Controllers, JWT, rate limiting, OpenAPI, the database bootstrapper. | all |
| `Nexus.Tests` | xUnit tests for the domain and security code. | Domain, Application |

Dependencies point inward, so the rules that matter most (pricing, SLA, capacity) can be tested without a database.

## Database

Five schemas: `core` (users, audit, governorates), `crm` (customers, plans, subscriptions, tickets), `billing` (usage, invoices, payments),
`network` (sites, fiber lines, teams, incidents), `enterprise` (facilities, accounts, catalog, orders).

```mermaid
erDiagram
  Customers ||--o{ Subscriptions : has
  Plans ||--o{ Subscriptions : priced_by
  Subscriptions ||--o{ UsageRecords : generates
  Subscriptions ||--o{ Invoices : billed_as
  Invoices ||--|{ InvoiceLines : contains
  Customers ||--o{ SupportTickets : raises
  Sites ||--o{ Incidents : affected
  FieldTeams ||--o{ Incidents : assigned
  Customers ||--o| EnterpriseAccounts : is
  EnterpriseAccounts ||--o{ ServiceOrders : places
  Facilities ||--o{ ServiceOrders : hosts
  ServiceCatalog ||--o{ ServiceOrders : sells
```

Design choices:

* **Usage records** are partitioned by month and stored in a **clustered columnstore index** (high compression, fast monthly aggregation). A rowstore index on `(SubscriptionId, UsageDate)` serves "show me this customer's usage".
* **Billing** (`billing.usp_RunBillingCycle`) rates a month with a handful of set-based statements, in one transaction, and skips subscriptions that already have an invoice for the period, so it is safe to repeat.
* **Revenue assurance** (`billing.fn_RevenueAssuranceFindings`) compares what the usage records justify with what was billed. The seed data deliberately contains a small number of under-billed invoices, unbilled subscriptions and usage after termination so the checks have something to find.
* **Overdue** is derived (`Issued` and past the due date), never stored, so it cannot go stale.
* **Timestamps are UTC.** The API writes them with a trailing `Z`; date-only values are shown in UTC in the UI so they never move by a day.

## Business rules

* **Rating:** monthly fee + data overage (MB above quota x rate) + voice overage (minutes above allowance x rate), each rounded to 2 decimals half away from zero, plus 14% VAT. The SQL procedure and the C# `RatingEngine` implement the same rule.
* **SLA:** critical 4 h, major 8 h, minor 24 h. An open incident is *at risk* after 75% of its window and *breached* after 100%.
* **Dispatch:** an available team with the right skill (fiber cut -> Fiber, power -> Power, otherwise Equipment) and fewer than 6 active incidents; same governorate first, then lowest load.
* **Capacity:** an order can only be provisioned if racks and power after the order stay within the facility totals. Health is *Warning* from 80% and *Critical* from 90%.

## Security

* Passwords: PBKDF2-SHA256, 210,000 iterations, per-user salt, constant-time comparison; unknown e-mail and wrong password take the same time.
* JWT (HMAC-SHA256) with `role` and `cid` claims. The customer portal takes the customer id **only from the token**.
* Login is rate limited (10 attempts per minute per client).
* All write operations are written to `core.AuditLog`.
* Secrets come from environment variables (`Jwt__Key`, connection string). Defaults are for local development only.

## Front end

* Angular standalone components, signals and lazy-loaded routes; no UI framework, no chart library (small SVG components).
* Arabic and English dictionaries with the same keys (a unit test fails if they drift apart). Layout uses CSS logical properties, so RTL needs no separate stylesheet.
* Fonts (IBM Plex Sans Arabic) are bundled, so the app works offline.

## Where real systems would plug in

| Today (demo) | In a real deployment |
|---|---|
| Seeded usage records | Mediation / CDR feed loaded into `billing.UsageRecords` |
| `Sites`, `FiberLines`, incident creation by hand | Alarm feed or inventory system creating incidents |
| Demo users in `core.Users` | The operator's identity provider (OIDC) |
| Payments recorded by the API | Payment gateway callbacks |
