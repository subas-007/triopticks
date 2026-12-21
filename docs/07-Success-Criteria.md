# 07 — Success Criteria

A criterion passes only on **evidence**: CI output, a test report, or a recorded UAT run. "Looks right" is not evidence (§0.3, §18.3).

## 1. Product success criteria (R1 acceptance)

| ID | Criterion | Measure / threshold | Evidence | Source |
|---|---|---|---|---|
| SC-01 | Fast onboarding | Clean clone → running app with demo data in **≤ 15 min** using only the README, by a developer who did not build it | Timed run log | §17 |
| SC-02 | Complete R1 scope | 100 % of R1 MUST requirements (01-SRS) have a passing automated test or a passed UAT case | RTM report | §17 |
| SC-03 | Authorization correctness | Oracle test green over ≥ 200 randomized worlds; role × model × verb × in/out-of-scope matrix 100 % green; 0 leaked objects in list endpoints | CI artifacts | §6.3, §8.4 |
| SC-04 | Single access path | CI grep finds 0 uses of `RoleAssignment.objects` outside `iam/`; 0 permission filtering in components/serializers (code review checklist) | CI log | §18.5 |
| SC-05 | Workflow correctness | All 30 assignment transition cells tested (10 valid, 20 → 409); submit-with-gaps returns `missing` list | pytest report | §7.6 |
| SC-06 | Computation correctness | All 25 cells of the demo matrix + edge rows; quadrant 27 rows; metrics fixtures exact; frontend preview equals backend on shared fixtures | pytest + vitest | §7, §18.6 |
| SC-07 | Honest dashboard | Analytics numbers equal asserted values for 2 users with different scopes; 0 hard-coded metrics; every card navigates to a list whose count equals the card | AT-RPT + E2E | §12, §17 |
| SC-08 | File security | Polyglot, SVG, HTML, oversize all rejected; unauthorized download → 404; required headers present on 100 % of downloads | pytest | §6.6 |
| SC-09 | API contract | `spectacular --validate --fail-on-warn` passes; every §9.2 endpoint has happy + validation + unauthorized tests | CI | §14 |
| SC-10 | Coverage | ≥ 85 % lines on `iam/` and `core/`; ≥ 75 % overall | coverage.xml | §14 |
| SC-11 | Accessibility | axe: 0 serious/critical on all main pages in light and dark; keyboard-only completion of E2E flows 2, 3, 4 | Playwright report | §11.4 |
| SC-12 | Responsive | Main pages usable at 360 / 768 / 1280 px with no horizontal scroll on content; drawer < 1024 px | Screenshot set | §11.4 |
| SC-13 | Security hygiene | 0 high/critical findings in pip-audit / pnpm audit; gitleaks clean; DEBUG=False in images; startup fails without secret key | CI | §8 |
| SC-14 | Persistence | Data survives `docker compose restart` and browser reloads (UAT-OPS-03) | UAT record | §17 |
| SC-15 | UX states | Every list/page shows empty, loading, error and validation states (checklist per page, 100 %) | UAT-UI-08 | §11.4 |
| SC-16 | Licensing | Only the synthetic library bundled; LICENSE + NOTICE correct; no source branding | Inspection checklist | §2 |
| SC-17 | Honest reporting | `docs/OPEN_QUESTIONS.md` lists every deviation, each with resolution or owner; CHANGELOG per phase | Docs review | §17 |
| SC-18 | UAT sign-off | 100 % of UAT cases marked **Critical/High** pass; ≥ 95 % of all UAT cases pass; 0 open Sev-1/Sev-2 defects | UAT report | 10-UAT |

## 2. Phase exit gates (§16)

Every phase additionally requires: CI fully green, `make up && make seed` runnable, README updated, `docs/CHANGELOG.md` entry with done / not done, and the actual test command output pasted into the phase report.

### Gate G1 — Foundation
| # | Check | Pass when |
|---|---|---|
| G1.1 | Fresh clone → `make setup migrate up` | All containers healthy |
| G1.2 | First-run creates admin; second call → 403 | UAT-AUTH-07/08 |
| G1.3 | Admin creates domain, perimeter, user with Analyst role on that domain | UAT-ORG-01/04/06 |
| G1.4 | Analyst sees only that domain's perimeters — UI **and** API | UAT-RBAC-01 + AT-IAM-ROLEMATRIX |
| G1.5 | Reader PATCH returns 403 | UAT-RBAC-04 |
| G1.6 | Oracle test + role matrix green | CI |
| G1.7 | Security headers, hardened containers, OpenAPI valid | AT-SEC-HEADERS, compose inspection |

### Gate G2 — Libraries & compliance
| # | Check | Pass when |
|---|---|---|
| G2.1 | E2E flow 2 (audit → assign → submit → request changes → resubmit → close) | Playwright green |
| G2.2 | E2E flow 3 without dashboard part (gap → control) | green |
| G2.3 | E2E flow 6 (evidence upload/download) | green |
| G2.4 | Every invalid transition → 409; every unauthorized edit → 403/404 | AT-WF-STATEMACHINE, AT-WF-AUDITEE-GATE |
| G2.5 | Library suite (load, schema reject, duplicate, missing dep, unload in use, read-only) | AT-LIB-* |

### Gate G3 — Assets, risk, analytics (= R1 done)
| # | Check | Pass when |
|---|---|---|
| G3.1 | E2E flows 1–6 | all green |
| G3.2 | a11y suite light + dark | 0 serious/critical |
| G3.3 | Analytics exact numbers for 2 scoped users | AT-RPT-SCOPED-NUMBERS |
| G3.4 | Definition of Done §17 (all 12 boxes) | SC-01…SC-17 |
| G3.5 | UAT executed by business users | SC-18 |

## 3. Operational KPIs (track after R1 go-live; targets proposed, Spec silent)

| KPI | Target |
|---|---|
| API p95 latency (lists) | ≤ 500 ms on reference hardware with demo + 5 000 RAs |
| Audit tree load p95 | ≤ 1 s |
| Escaped Sev-1/2 defects in first 30 days | 0 |
| Authorization-related defects | 0 (any one triggers a new oracle case) |
| Mean time to restore from `pg_dump` (documented procedure) | ≤ 30 min |
