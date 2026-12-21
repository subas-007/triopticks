# Changelog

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
