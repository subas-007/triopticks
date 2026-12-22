# Changelog

## Phase 1 — Foundation — 2026-12-22

Branch `phase-1-foundation`: 54690e3 (backend), c2020be (ops), 1edeed7 (OQ-21/22), 27099b2 (frontend), c52e2f9 (UI-check fixes, frontend image, Caddy), b25bdb6 (CSV export, `docs/api.md`), 4c3bfef (Makefile).

**Done**
- 1.1 Repo layout per §4.2, settings from the environment, structlog with redaction of secrets, and a startup refusal of a missing or default `DJANGO_SECRET_KEY` when DEBUG is off.
- 1.2 Compose stack: PostgreSQL 18, backend, frontend and Caddy 2.11. Backend and frontend images run as non-root on read-only filesystems with health checks. Caddy sends CSP, HSTS, `X-Frame-Options: DENY` and `nosniff`. The Makefile provides `setup`, `db`, `migrate`, `up`, `down`, `test` and more. `/api/health/` and `/api/build/`.
- 1.3 IAM models: folders with closure, perimeters, users (Argon2), groups, roles, role assignments and PATs. Every domain gets its builtin roles and groups (for example *Acme - Analyst*).
- 1.4 The resolver `iam/rbac.py` is the single access path. `BaseModelViewSet` and `RBACPermissions` sit on top of it, with a startup check of scope fields. Lists are scoped, out-of-scope detail returns 404, and denied writes return 403. ADR-0008 closes the role-assignment escalation found while building it (OQ-22).
- 1.5 Auth: login with a throttle and identical failures (LG-01), logout, current-user (permissions by folder, LG-23), first-run, change-password, and PATs whose secret is shown once.
- 1.6 SvelteKit 3 BFF: an `HttpOnly`/`Secure` token cookie; the session hook and guard; login, logout and a three-step first run. The `/fe-api` proxy sends a method other than GET/HEAD/OPTIONS only from the app's own origin. It refuses path tricks (`%2e%2e`, `%5C`, `%2F%2F`) and drops `Set-Cookie`. `next` follows only NEXT_SAFE (LG-22).
- 1.7 Shell: the sidebar from `navData.ts` in the docs/12 order, with per-item visibility from permissions (LG-23). Top bar with breadcrumbs, title, domain switcher, theme (light/dark/system) and a user menu. A drawer below 1024 px. Paraglide en, with a fr stub (missing keys fall back to en). Error pages for 403, 404 and 500.
- 1.8 Generic CRUD from the registry in `crud.ts`: ModelTable (search, filters, sort, pagination, row actions by rights, loading/empty/error states), DetailView, ModelForm (superforms + zod; server errors on fields), CreateModal, and DeleteConfirmModal with cascade-info (folders need the name typed). Also choice endpoints and **CSV export** of every list: `GET /api/<resource>/export/csv/` keeps the list's scope and filters and neutralises formulas, and an "Export CSV" button in the list toolbar.
- 1.9 IAM screens through the generic CRUD: domains, perimeters, users (deactivate/activate), user groups (add/remove members), roles, role assignments.
- 1.10 Filtering labels, global settings, feature flags, the audit log (admin), and the `ref_id` generator (`PER-1`, …).
- 1.11 OpenAPI at `/api/schema/` (`spectacular --validate --fail-on-warn` is clean). [`docs/api.md`](api.md) covers authentication, scope rules, list conventions, CSV export and errors.
- UI: theme tokens P1 (Clear Blue) and P2 (dark), and semantic elements P3. All three were agreed with the frontend plan on 2026-12-22.

**Not done**
- **E2E-1 (Playwright) and the axe a11y run, light and dark, are not automated yet.** The exit gate was walked by script over HTTP (below), not in a browser. Contrast in dark mode, the scrim, and the toaster colours have not been checked on screen. The CI comment ties E2E and a11y to the seeded demo (WBS 3.6).
- First run step 3, "Load demo data", offers only *Skip*. The seed endpoint arrives with WBS 3.6.
- French holds only the stub keys; the remaining ~210 messages show in English.
- CI hasn't been confirmed on GitHub from this machine (no `gh`). Every CI command was run locally and passed (below).

**Known defects / open items** (left open after the second UI check; the limit is two fix rounds)
1. Settings → Access tokens: *Revoke* opens a dialog titled "Delete {name}?" with a *Delete* button and a "Deleted" toast. That is two names for one action. Fix: title, confirm and toast props on DeleteConfirmModal.
2. User menu → *Profile* opens `/settings/preferences`, which holds only theme and language. It needs either a real profile page or the label "Preferences".
3. A `?folder=` the user can't see is now ignored (fixed 2026-12-22, b25bdb6), but the active-filter chip still shows the raw id from the URL until the filter is cleared.
- OQ-21 (Analyst creating local reference controls and threats): **resolved 2026-12-22, PO: yes.** Domain managers and Analysts get add/change/delete on ReferenceControl and Threat in their domains; library objects stay read-only. The role matrix carries it now; it takes effect when the models land in WBS 2.1–2.2.
- Kept by decision: the audit log sits under Settings, because the docs/12 sidebar is binding. The Checkbox keeps its inline label.

**Fixed during the phase (worth knowing)**
- Caddy's site default was the bare `:8443`, for which Caddy's internal TLS cannot issue a certificate, so HTTPS failed. It is now `localhost:8443` (`CADDY_SITE` in `.env.example`).
- `make migrate` connected to a database nothing had started, so `make setup migrate up` failed on a fresh clone. `migrate` now depends on `db`, which waits until Postgres is healthy.

**Test results (local, 2026-12-22)**
```
backend$ uv run ruff check . && uv run ruff format --check .
All checks passed!
44 files already formatted
backend$ uv run mypy .
Success: no issues found in 34 source files
backend$ uv run python manage.py spectacular --validate --fail-on-warn --file …   -> exit 0
backend$ uv run pytest --cov
125 passed
TOTAL 1555 stmts, 97 missed, 94%     (gate >= 75)
iam/* + core/*: 94%                  (gate >= 85)    iam/rbac.py 91%
backend$ uv run pytest iam/tests/test_access_oracle.py iam/tests/test_role_matrix.py
46 passed
frontend$ pnpm run check   -> 0 ERRORS 0 WARNINGS
frontend$ pnpm run lint    -> All matched files use Prettier code style! (eslint clean)
frontend$ pnpm exec vitest run
Test Files 4 passed (4)   Tests 74 passed (74)
frontend$ pnpm run build && pnpm audit   -> built; no known vulnerabilities
```

**Gate checks: exit gate, on a fresh clone of the pushed branch, through Caddy at https://localhost:8443**

`make` isn't installed on the test machine, so the `setup`, `migrate` and `up` recipes were run line by line, as written.

| Check | Result |
|---|---|
| Fresh clone runs `make setup migrate up` | Pass: `.env` created with a generated secret, migrations applied, all four services healthy |
| Signed out, `/perimeters` | `303 /login?next=%2Fperimeters` |
| First run creates the admin, then closes | `303 …/first-run?step=2`; then `{"available":false}` |
| Admin creates domain Acme + perimeter "Office network" (and a second domain "Other" with "Other secret") | Pass |
| Analyst and reader put in *Acme - Analyst* / *Acme - Reader* | 200 each |
| Analyst sees only Acme's perimeters | API: `Office network`; UI: 1 row; CSV: 1 row |
| Reader sees only Acme's perimeters | API: `Office network`; UI: 1 row; CSV: 1 row |
| Admin sees both | `Office network, Other secret` |
| Reader PATCH | **403** |
| Analyst PATCH in own domain | 200 |
| Analyst GET of the other domain's perimeter | 404 |
| Cross-origin PATCH through `/fe-api` | 403 |
| `next=//evil.example` | lands on `/analytics` |
| Token cookie | `HttpOnly`, `Secure` |
| CSP, HSTS, X-Frame-Options, X-Content-Type-Options | all 4 present |
| Oracle and role-matrix tests | 46 passed |

**Next step:** start Phase 2 / S3 with WBS 2.1 (library JSON Schema, upload and import). Add Playwright E2E-1 and the axe run when the demo seed lands (WBS 3.6), and fix open items 1–2 alongside.

## Phase 0 — Readiness — 2026-12-21

**Done**
- 0.1 Blocking open questions OQ-01, OQ-03 and OQ-04 were resolved by the product owner (recorded earlier; ADR-0004).
- 0.2 Every stack version was checked against PyPI, npm and endoflife.date on 2026-12-21 and recorded in [ADR-0001](decisions/0001-stack-versions.md). This resolves OQ-02. Main choices: Python 3.14, Django 6.1, DRF 3.18, PostgreSQL 18, Node 26 LTS, **SvelteKit 3** / Svelte 5 / Vite 8, Tailwind 4, TypeScript 6.0, pnpm 12.
- 0.3 The workspace is a new repo, not the source repo (checklist below).
- 0.4 Draft demo library [`backend/library/demo/demo-security-baseline.yaml`](../backend/library/demo/demo-security-baseline.yaml): 4 sections (GOV, ACC, OPS, RES), 16 requirements, 10 reference controls, 6 threats, the 5×5 matrix. The Appendix B objects are kept verbatim. It is checked by `scripts/check_demo_library.py`.
- 0.5 CI skeleton [`.github/workflows/ci.yml`](../.github/workflows/ci.yml): hygiene (gitleaks, the RoleAssignment grep rule, the demo-library check) runs now. The backend job (ruff, mypy, makemigrations check, pytest on Postgres 18 with the coverage gates, spectacular validate, pip-audit) and the frontend job (lint, svelte-check, vitest, pnpm audit) switch on when `backend/pyproject.toml` and `frontend/package.json` exist.
- Wrote ADR-0002 … ADR-0007 in `docs/decisions/`. The pack already referred to them, but the files didn't exist.

**Not done**
- The product owner hasn't reviewed the demo library's synthetic content yet (OQ-11 stays open until then).
- CI hasn't run on GitHub yet; only local runs are recorded below. The CI jobs for building images, E2E and a11y come in S1 (WBS 1.2).
- The real library JSON Schema and loader are Phase 2 (FR-LIB-01). The Phase 0 check is structural only.

**Known defects / risks**
- drf-spectacular 0.30 and pytest-django 4.14 don't declare Django 6.1 support yet. S1 has to prove they work, or fall back to Django 6.0 (ADR-0001).
- TypeScript is held at 6.0.x because typescript-eslint only supports `<6.1`.

**0.3 checklist (§18.1): new repo, not the source repo**
| Check | Result |
|---|---|
| Repo root | `c:\Users\onlys\triopticks`, remote `github.com/subas-007/triopticks.git` |
| Not `ciso-assistant-community` | Pass: different name and remote, and the only history is this pack |
| No `enterprise/` directory | Pass: `find . -name enterprise` returns nothing |
| No source branding | Pass: `grep -rli "ciso-assistant\|intuitem"` returns no files |
| No copied source code | Pass: the repo holds only docs, the synthetic library, two check scripts and CI |

**Test results (local, 2026-12-21)**
```
$ uv run --no-project --with pyyaml python scripts/check_demo_library.py
counts: {'sections': 4, 'requirements': 16, 'reference_controls': 10, 'threats': 6, 'matrices': 1}
OK
# negative check: a copy with grid[4][4] changed and a broken parent_urn
FAILED (4 errors)   -> exit 1
$ sh scripts/check_single_access_path.sh
single-access-path: OK
# negative check: a planted backend/core/_probe.py with RoleAssignment.objects -> exit 1
$ docker run rhysd/actionlint:1.7.12 -no-color        -> exit 0 (no findings)
$ docker run ghcr.io/gitleaks/gitleaks:v8.30.1 dir /repo --redact
INF no leaks found
```

**Gate checks**
- G0 "pipeline green on empty repo": green locally; the GitHub run is pending the push.
- No remaining Phase 0 blocking questions (OQ-02 resolved).

**Next step:** have the product owner review the demo-library content (OQ-11). Then start Phase 1 / S1: slice 1.1 (repo layout, env settings, structlog redaction, secret-key check), and the Django 6.1 compatibility proof for drf-spectacular and pytest-django.
