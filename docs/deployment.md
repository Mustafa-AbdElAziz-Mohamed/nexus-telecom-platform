# Deployment

## Option A: one server with Docker Compose

Works on any VPS with Docker (2 vCPU and 4 GB RAM minimum, 8 GB recommended while the demo data is generated).

```bash
git clone <your repository url> nexus && cd nexus
cp .env.example .env
nano .env            # set SA_PASSWORD and JWT_KEY to long random values
docker compose up -d --build
docker compose logs -f api        # watch the first-start data generation
```

Put an HTTPS reverse proxy in front of the `web` container (port 8080). With Caddy, for example:

```
nexus.example.com {
    reverse_proxy localhost:8080
}
```

## Option B: pre-built images

Pushing a tag such as `v1.0.0` runs `.github/workflows/publish-images.yml`, which publishes
`ghcr.io/<owner>/<repo>-api` and `ghcr.io/<owner>/<repo>-web`. Use them in your own compose file or on a container platform.

## Settings

| Setting | Where | Purpose |
|---|---|---|
| `ConnectionStrings__Nexus` | API environment | SQL Server connection |
| `Jwt__Key` | API environment | Token signing secret, 32+ random characters |
| `Jwt__ExpiryMinutes` | API environment | Token lifetime (default 120) |
| `Database__AutoInit` | API environment | `false` if you manage the database yourself |
| `Seed__Customers`, `Seed__UsageRows`, ... | API environment | Size of the generated demo data |
| `Cors__AllowedOrigins__0` | API environment | Only needed if the web app is on another origin |

## Before you show it to other people

- [ ] Change `SA_PASSWORD` and `JWT_KEY`.
- [ ] Serve it over HTTPS.
- [ ] Set `SHOW_DEMO_ACCOUNTS = false` in `src/web/src/app/core/config.ts` if the site is public, or change the demo passwords in `database/02_reference_data.sql`.
- [ ] Do not publish port 1433 to the internet (remove the `ports` entry of the `db` service).
- [ ] Back up the `nexus-sql` volume if you add data you care about.

## Running the database yourself

Run the scripts in order against SQL Server 2019 or newer: `00_create_database.sql` (on `master`, replace `{{DB}}`), `01_schema.sql`, `02_reference_data.sql`, `03_procedures.sql`, then optionally `04_seed_bulk.sql` on a single connection. Set `Database__AutoInit=false` for the API.
