# 09 — Test Strategy & Plan

## 1. Test levels

| Level | Tool | Owner | Runs | Scope |
|---|---|---|---|---|
| Unit (rules) | pytest | Dev/agent | every commit | LG-01…LG-25 as parametrized tables; services |
| IAM | pytest | Dev/agent | every commit | oracle, role matrix, link fields, create/move, inactive user, PAT |
| API contract | pytest + drf-spectacular | Dev/agent | every commit | every §9.2 endpoint: happy + validation + unauthorized; schema validate |
| Workflow | pytest | Dev/agent | every commit | 30-cell transition matrix, submit gaps, auditee gate per state, lock |
| Library | pytest | Dev/agent | every commit | LG-07 cases |
| Files | pytest | Dev/agent | every commit | LG-16/17 cases |
| Frontend unit | Vitest + Testing Library | Dev/agent | every commit | crud registry, zod mapping, risk preview (shared fixtures), nav visibility, next-param guard |
| E2E | Playwright vs compose + seed | Dev/agent | every merge to main | flows E2E-1…E2E-6 (§14) |
| a11y | @axe-core/playwright | Dev/agent | every merge | main pages, light + dark |
| Performance smoke | k6 or pytest-benchmark (proposed) | Dev | per phase | NFR-PRF-01 |
| UAT | Manual scripts (10-UAT) | Business testers | after G3 | persona journeys |

## 2. Automated suite catalogue

| Suite ID | File (planned) | Covers |
|---|---|---|
| AT-IAM-ORACLE | `backend/iam/tests/test_access_oracle.py` | LG-03 invariant over ≥200 random worlds (seeded, reproducible) |
| AT-IAM-ROLEMATRIX | `backend/iam/tests/test_role_matrix.py` | §6.2 generated: 6 roles × models × 4 verbs × {in, out of scope} → expected 2xx/403/404 |
| AT-IAM-LINKS / CREATE / MOVE / SCOPEFIELD | `backend/iam/tests/` | LG-06, startup check |
| AT-AUTH-* | `backend/iam/tests/test_auth.py` | LG-01, LG-02, TTL, logout revoke, deactivate revoke, PAT |
| AT-FE-HOOKS / PROXY-CSRF | `frontend/tests/` | LG-22 |
| AT-LIB-* | `backend/library/tests/` | LG-07 |
| AT-CMP-* | `backend/core/tests/test_compliance.py` | LG-08…LG-12, create/baseline/export |
| AT-WF-* | `backend/core/tests/test_assignments.py` | LG-13, LG-04 |
| AT-CTL-* | `backend/core/tests/test_controls.py` | LG-14, LG-15, reuse |
| AT-FILES-* / AT-EVD-REVISION | `backend/core/tests/test_evidence.py` | LG-16, LG-17, immutability |
| AT-AST-* | `backend/core/tests/test_assets.py` | LG-18, LG-19, inheritance |
| AT-RSK-* | `backend/core/tests/test_risk.py` | LG-20 (30 rows), immutability, matrix API |
| AT-RPT-SCOPED-NUMBERS | `backend/core/tests/test_analytics.py` | exact numbers for 2 users |
| AT-PLT-* | `backend/*/tests/` | health, audit log, labels, flags, ref_id concurrency |
| AT-SEC-HEADERS / SETTINGS | `backend/config/tests/` + Caddy smoke | NFR-SEC-03/04 |
| AT-SEED-IDEMPOTENT | `backend/core/tests/test_seed.py` | seed twice → same counts, non-demo data untouched |
| E2E-1…6 | `frontend/e2e/*.spec.ts` | §14 flows |
| AT-A11Y-AXE | `frontend/e2e/a11y.spec.ts` | NFR-A11Y-01 |

## 3. Test data

- **Unit/IAM:** factories (factory_boy) and the randomized world generator (seeded).
- **E2E/UAT:** `seed_demo --reset` world (§13): 2 domains, 5 users, demo library, 2 audits, assignments, 12 controls (3 overdue), 8 evidences (2 expired), 8 assets, 8 scenarios. Expected analytics numbers per user are pinned in `backend/core/tests/fixtures/analytics_expected.json`.
- **Shared fixtures:** `fixtures/demo_matrix_levels.json`, `fixtures/quadrant.json`, `fixtures/metrics_cases.json` consumed by both pytest and Vitest.
- **Time:** tests that depend on "today" patch `core.clock.today()`; E2E uses an admin-only test hook enabled only when `E2E_CLOCK_ENABLED=True` (never in production images; see OQ-08).

## 4. Environments

| Env | Composition | Purpose |
|---|---|---|
| Local dev | `make dev` (backend :8000, frontend :5173, postgres) | development |
| CI | Postgres service + compose for E2E | gating |
| UAT | `make up && make seed` on a clean host, HTTPS :8443 | business acceptance |

## 5. Entry / exit criteria

| Stage | Entry | Exit |
|---|---|---|
| Phase test | slice code complete | focused tests green; full suite green before gate |
| E2E | images build; seed succeeds | 6 flows green twice in a row (flake check) |
| UAT | G3 passed; UAT env seeded; testers briefed | SC-18 met |

## 6. CI quality gates (non-test)

| Gate | Command | Fails when |
|---|---|---|
| Lint | `ruff check`, `eslint`, `prettier --check` | any error |
| Types | `mypy`, `svelte-check` | any error |
| Coverage | `pytest --cov` | iam/core < 85 %, overall < 75 % |
| Migrations | `manage.py makemigrations --check` | missing migration |
| Schema | `manage.py spectacular --validate --fail-on-warn` | any warning |
| Single path | `grep -rn "RoleAssignment.objects" backend --exclude-dir=iam` | any hit |
| Raw SQL | ruff rule S608 / custom grep for `.raw(` / `execute(f"` | any hit |
| Unsafe HTML | grep `{@html` without `sanitize(` | any hit |
| Deps | `pip-audit`, `pnpm audit --audit-level high` | high/critical |
| Secrets | `gitleaks detect` | any finding |
| i18n | lint rule: no string literals in `.svelte` markup | any hit |
| Licensing | check bundled libraries have `copyright` and are in the allow list | violation |

## 7. Defect management

| Severity | Definition | Example | Release blocker |
|---|---|---|---|
| Sev-1 | Security/authorization breach, data loss | out-of-scope object visible; file served without check | Yes |
| Sev-2 | Core flow broken, wrong computed value | submit allowed with gaps; wrong risk level | Yes |
| Sev-3 | Feature degraded with workaround | CSV missing a column | No (fix in next sprint) |
| Sev-4 | Cosmetic | alignment, copy | No |

Every Sev-1 authorization defect adds a new oracle/matrix case before the fix (regression proof).
