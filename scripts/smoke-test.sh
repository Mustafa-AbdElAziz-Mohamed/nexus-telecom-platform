#!/usr/bin/env bash
# End-to-end smoke test against a running API (used by CI, handy locally too).
#   ./scripts/smoke-test.sh [base-url]        default: http://localhost:5080
# Needs: curl and jq.
set -uo pipefail

BASE="${1:-http://localhost:5080}"
TIMEOUT="${WAIT_SECONDS:-1200}"
PASSWORD="Nexus@2026"
FAILED=0

say()  { printf '%s\n' "$*"; }
pass() { printf '  ok   %s\n' "$*"; }
fail() { printf '  FAIL %s\n' "$*"; FAILED=$((FAILED + 1)); }

say "Waiting for the database to be ready at $BASE (up to ${TIMEOUT}s) ..."
START=$(date +%s)
while true; do
  BODY=$(curl -s --max-time 5 "$BASE/api/system/status" || true)
  STATE=$(printf '%s' "$BODY" | jq -r '.state // empty' 2>/dev/null || true)
  [ "$STATE" = "ready" ] && break
  if [ "$STATE" = "failed" ]; then say "Database initialization FAILED: $BODY"; exit 1; fi
  if [ $(( $(date +%s) - START )) -gt "$TIMEOUT" ]; then say "Timed out. Last status: ${BODY:-none}"; exit 1; fi
  sleep 5
done
say "Database is ready after $(( $(date +%s) - START ))s."

login() {
  curl -s --max-time 30 -X POST "$BASE/api/auth/login" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"$PASSWORD\"}" | jq -r '.token // empty'
}

# expect <label> <expected-http-code> <token> <method> <path> [json-body]
expect() {
  local label="$1" want="$2" token="$3" method="$4" path="$5" data="${6:-}"
  local args=(-s -o /tmp/smoke-body.json -w '%{http_code}' --max-time 600 -X "$method" "$BASE$path")
  [ -n "$token" ] && args+=(-H "Authorization: Bearer $token")
  [ -n "$data" ] && args+=(-H 'Content-Type: application/json' -d "$data")
  local got; got=$(curl "${args[@]}")
  if [ "$got" = "$want" ]; then pass "$label ($got)"; else fail "$label expected $want got $got: $(head -c 300 /tmp/smoke-body.json)"; fi
}

say "Signing in"
ADMIN=$(login admin@nexus.demo);       [ -n "$ADMIN" ]    && pass "admin login"    || fail "admin login"
CUSTOMER=$(login customer@nexus.demo); [ -n "$CUSTOMER" ] && pass "customer login" || fail "customer login"
[ -z "$ADMIN" ] && { say "Cannot continue without an admin token."; exit 1; }

say "Staff endpoints"
expect "executive dashboard"        200 "$ADMIN" GET /api/dashboard/executive
expect "customers list"             200 "$ADMIN" GET '/api/customers?page=1&pageSize=5'
expect "customer detail"            200 "$ADMIN" GET /api/customers/1
expect "plans"                      200 "$ADMIN" GET /api/plans
expect "governorates"               200 "$ADMIN" GET /api/governorates
expect "billing dashboard"          200 "$ADMIN" GET /api/billing/dashboard
expect "invoices list"              200 "$ADMIN" GET '/api/billing/invoices?page=1&pageSize=5'
expect "overdue invoices"           200 "$ADMIN" GET '/api/billing/invoices?status=Overdue'
expect "billing runs"               200 "$ADMIN" GET /api/billing/cycles
expect "revenue assurance"          200 "$ADMIN" GET '/api/billing/revenue-assurance?top=10'
expect "rating simulation"          200 "$ADMIN" POST /api/billing/rating/simulate '{"planId":2,"dataMb":180000,"voiceMinutes":0}'
TOTAL=$(jq -r '.total // empty' /tmp/smoke-body.json)
awk -v t="$TOTAL" 'BEGIN { exit !(t == 558.6) }' && pass "Fiber 200 with 180 GB costs 558.60 (480 + 10 overage + 14% VAT)" || fail "rating total was '$TOTAL', expected 558.6"
expect "noc dashboard"              200 "$ADMIN" GET /api/noc/dashboard
expect "active incidents"           200 "$ADMIN" GET '/api/noc/incidents?activeOnly=true'
expect "breached incidents"         200 "$ADMIN" GET '/api/noc/incidents?slaState=Breached'
expect "teams"                      200 "$ADMIN" GET /api/noc/teams
expect "sites search"               200 "$ADMIN" GET '/api/noc/sites?search=Cairo'
expect "enterprise dashboard"       200 "$ADMIN" GET /api/enterprise/dashboard
expect "enterprise accounts"        200 "$ADMIN" GET /api/enterprise/accounts
expect "enterprise orders"          200 "$ADMIN" GET '/api/enterprise/orders?status=Requested'
expect "service catalog"            200 "$ADMIN" GET /api/enterprise/catalog
expect "capacity check"             200 "$ADMIN" GET '/api/enterprise/capacity-check?facilityId=1&serviceId=1&quantity=1'
expect "audit log"                  200 "$ADMIN" GET /api/audit

say "Write operations"
SITE=$(curl -s -H "Authorization: Bearer $ADMIN" "$BASE/api/noc/sites?search=Cairo" | jq -r '.[0].siteId // empty')
if [ -n "$SITE" ]; then
  expect "create incident (auto-assign)" 201 "$ADMIN" POST /api/noc/incidents \
    "{\"siteId\":$SITE,\"title\":\"Smoke test incident\",\"description\":null,\"category\":\"FiberCut\",\"severity\":2,\"autoAssign\":true}"
  INC=$(jq -r '.incidentId // empty' /tmp/smoke-body.json)
  [ -n "$INC" ] && expect "read incident back" 200 "$ADMIN" GET "/api/noc/incidents/$INC"
else
  fail "no site found for the incident test"
fi
expect "create customer" 201 "$ADMIN" POST /api/customers \
  '{"fullName":"Smoke Test Customer","segment":"Residential","email":null,"phone":"01011112222","governorateId":1}'
expect "invalid billing period is refused" 400 "$ADMIN" POST /api/billing/cycles '{"periodStart":"2999-01-01T00:00:00Z"}'

say "Customer portal"
if [ -n "$CUSTOMER" ]; then
  expect "portal overview" 200 "$CUSTOMER" GET /api/portal/overview
  expect "portal invoices" 200 "$CUSTOMER" GET /api/portal/invoices
  expect "portal tickets"  200 "$CUSTOMER" GET /api/portal/tickets
  expect "create ticket"   201 "$CUSTOMER" POST /api/portal/tickets \
    '{"category":"Speed","subject":"Smoke test ticket","description":null,"subscriptionId":null}'
fi

say "Security rules"
expect "no token is refused"                 401 ""          GET /api/customers
expect "customer cannot open billing"        403 "$CUSTOMER" GET /api/billing/dashboard
OTHER=$(curl -s -H "Authorization: Bearer $ADMIN" "$BASE/api/billing/invoices?page=1&pageSize=50" | jq -r '[.items[] | select(.customerId != 1)][0].invoiceId // empty')
if [ -n "$OTHER" ]; then
  expect "customer cannot read another customer's invoice" 404 "$CUSTOMER" GET "/api/portal/invoices/$OTHER"
else
  fail "could not find an invoice of another customer"
fi
BADLOGIN=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/auth/login" -H 'Content-Type: application/json' -d '{"email":"admin@nexus.demo","password":"wrong"}')
[ "$BADLOGIN" = "401" ] && pass "wrong password is refused (401)" || fail "wrong password returned $BADLOGIN"

say ""
if [ "$FAILED" -eq 0 ]; then say "All checks passed."; else say "$FAILED check(s) failed."; fi
exit "$FAILED"
