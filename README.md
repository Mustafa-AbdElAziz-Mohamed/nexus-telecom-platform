# Nexus Telecom Platform

![CI](../../actions/workflows/ci.yml/badge.svg)

One platform that brings together the three things a telecom operator runs every day:
**billing and revenue**, **network operations**, and **enterprise / data-center services**, with a self-service
portal for customers. Built with **SQL Server**, a **.NET 10** API and an **Angular** web app, in **Arabic and English** (full RTL).

> This is an independent portfolio project. It is built from public knowledge of how telecom operators work and
> runs entirely on **synthetic data**. It is not affiliated with any operator and contains no real customer data.

---

## What it does

| Module | What you can do | Why it matters |
|---|---|---|
| **Billing & revenue** | Rate millions of usage records into invoices with one set-based SQL run, collect payments, top up prepaid wallets, simulate a customer's bill, and run **revenue assurance** to find money that was earned but never billed. | Revenue growth |
| **Network operations (NOC)** | Open and dispatch incidents, auto-assign the right field team by skill, region and load, watch **SLA clocks** (on track / at risk / breached), see mean time to repair and SLA compliance. | Lower cost, faster repairs |
| **Enterprise & data center** | Sell racks, compute, storage and security services. Every order gets a **live capacity check** and cannot be provisioned beyond a facility's racks or power. | New revenue, no over-selling |
| **Customer portal** | A customer sees usage against their quota, an estimated bill, invoices, payments, and can pay, top up and raise support tickets. | Better customer experience |
| **Administration** | Plans and pricing, and an **activity log** of every change made in the system. | Control and audit |

Role-based access: **Admin, Billing, NOC, Enterprise, Customer**. Each role sees only its own area, and the API enforces it.

## Run it (one command)

You need Docker with about 4 GB of memory.

```bash
docker compose up --build
```

* Web app: <http://localhost:8080>
* API and Swagger UI: <http://localhost:5080/swagger>

The first start creates the database and generates the demo data (about **10 million usage records**, 250,000
customers, ~570,000 invoices, 150,000 tickets, 60,000 incidents). That takes a few minutes and the web app shows
a progress screen while it happens. Later starts are immediate because the data lives in a Docker volume.

Want it faster? Copy `.env.example` to `.env` and lower `SEED_CUSTOMERS` and `SEED_USAGE_ROWS`.

On a Mac with Apple Silicon the SQL Server image runs through emulation: enable "Use Rosetta" in Docker Desktop and give it at least 4 GB of memory.

### Demo accounts

All demo accounts use the password `Nexus@2026`. The login page has one-click buttons for them.

| Account | Role | Lands on |
|---|---|---|
| `admin@nexus.demo` | Admin | Executive dashboard |
| `billing@nexus.demo` | Billing | Billing overview |
| `noc@nexus.demo` | NOC | Network operations |
| `enterprise@nexus.demo` | Enterprise | Capacity overview |
| `customer@nexus.demo` | Customer | My services |

## Develop without Docker for the app

```bash
# 1. SQL Server (the API creates and seeds the database itself)
docker run -e "ACCEPT_EULA=Y" -e "MSSQL_SA_PASSWORD=Nexus#Dev2026!" -p 1433:1433 --name nexus-sql -d mcr.microsoft.com/mssql/server:2022-latest

# 2. API on http://localhost:5080 (needs the .NET 10 SDK)
cd src/api/Nexus.Api
dotnet run

# 3. Web app on http://localhost:4200 (needs Node 22), in a second terminal
cd src/web
npm ci
npm start
```

For a quicker first start, override the data size when starting the API:

```bash
Seed__Customers=20000 Seed__UsageRows=1000000 dotnet run
```

## How it is built

```
Angular 22 (standalone, signals, zoneless)  ->  ASP.NET Core 10 API (JWT)  ->  SQL Server 2022
 AR/EN + RTL, role-based routes                  Clean Architecture             partitioned columnstore, stored procedures
```

* **Database first.** The schema, indexes, billing procedure and seed data are plain SQL in [`database/`](database). The API applies them on start-up and is safe to restart.
* **Set-based billing.** `billing.usp_RunBillingCycle` rates a whole month inside SQL Server. The same rules exist in C# (`RatingEngine`) so they are unit tested and power the simulator; the smoke test checks that both agree.
* **Millions of rows on purpose.** Usage is a monthly-partitioned table with a clustered columnstore index plus a rowstore index for point lookups. [`database/benchmarks.sql`](database/benchmarks.sql) and [`docs/benchmarks.md`](docs/benchmarks.md) show how to measure it.
* **Business rules live in the domain layer** and are covered by tests: rating and VAT, SLA state, automatic team dispatch, data-center capacity, subscription and incident workflows.
* **Security.** JWT with roles, PBKDF2 password hashing, rate-limited login, customer data scoped by the id inside the token, and an audit trail. See [`docs/architecture.md`](docs/architecture.md).

More: [Architecture](docs/architecture.md) · [Benchmarks](docs/benchmarks.md) · [Deployment](docs/deployment.md) · [5-minute demo script](docs/demo-script.md) · [Executive summary](docs/executive-summary.md)

## Tests and quality gates

```bash
dotnet test src/api/Nexus.sln                          # 60+ unit tests on the business rules
cd src/web && npx ng test --watch=false                # web unit and page smoke tests
./scripts/smoke-test.sh http://localhost:5080          # end-to-end checks against a running API (needs curl and jq)
```

GitHub Actions (`.github/workflows/ci.yml`) runs three jobs on every push: API build and tests, web build and tests,
and an **end-to-end job** that starts a real SQL Server, lets the API create and seed the database, and runs the smoke test
(sign-in, every module, write operations and the security rules).

## Project layout

```
database/          SQL scripts: schema, reference data, procedures, bulk seed, benchmarks
src/api/           .NET solution: Domain, Application, Infrastructure, Api, Tests
src/web/           Angular app
scripts/           smoke-test.sh
docs/              architecture, benchmarks, deployment, demo script, executive summary
docker-compose.yml database + API + web
```

## Known limits (by design)

* Data is synthetic and the network is simulated. There is no real mediation, provisioning or inventory integration; those are the integration points listed in the architecture document.
* Prepaid charging is modeled as wallet top-ups and a monthly equivalent in the simulator, not as real-time online charging.
* Single tenant, single database. There is no AI component on purpose.
* The login page shows one-click demo buttons. Turn them off with `SHOW_DEMO_ACCOUNTS = false` in `src/web/src/app/core/config.ts` before using real data.

## License

MIT. See [LICENSE](LICENSE).
