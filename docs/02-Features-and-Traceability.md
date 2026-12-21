# 02 — Feature Catalog & Requirements Traceability Matrix

This document answers **"how is the application aligned with its features?"** Every feature maps forward to the requirements that define it, the design artifacts that shape it, the automated tests that prove it, the UAT scripts that accept it, and the phase that delivers it. Backward, every MUST requirement in 01-SRS appears in at least one feature (coverage check at the end).

## 1. Feature catalog (R1)

| ID | Feature | Persona value | Phase |
|---|---|---|---|
| F-01 | **Secure sign-in & sessions** (login, logout, first-run, rate limit, TTL, change password) | Everyone can get in safely; no token in the browser | P1 |
| F-02 | **Personal access tokens** | Automation scripts call the API as a user | P1 |
| F-03 | **Domains & perimeters** (folder tree, cascade delete with typed confirm) | Admin models the organization | P1 |
| F-04 | **Users, groups, roles, role assignments** (builtin groups per domain, custom roles) | Admin grants least privilege | P1 |
| F-05 | **Scoped RBAC engine** (single resolver, 404 on out-of-scope, link-field checks) | Every persona sees exactly their scope | P1 |
| F-06 | **App shell** (role-aware sidebar, top bar, domain switcher, theme, i18n, error pages) | Consistent, accessible navigation | P1 |
| F-07 | **Generic CRUD toolkit** (ModelTable / DetailView / ModelForm / modals, CSV export, choice endpoints) | Uniform list/detail/edit for every object | P1 |
| F-08 | **Platform services** (health, build info, audit log, filtering labels, global settings, feature flags, OpenAPI) | Operability, traceability, tagging | P1 |
| F-09 | **Library management** (upload, validate, import, unload, read-only referential objects, demo library) | Admin brings frameworks/catalogs in safely | P2 |
| F-10 | **Framework browser** (frameworks, requirement tree, reference controls, threats, risk matrices) | Everyone can consult the catalog | P2 |
| F-11 | **Compliance audits** (create with RA generation, IGs, baseline, metrics, lock, done-rule, CSV export) | Manager runs an audit and sees progress | P2 |
| F-12 | **Requirement assessment panel** (result, score, observation, controls, evidence, reviewer flag) | Analyst assesses quickly with keyboard | P2 |
| F-13 | **Assignment workflow** (delegation, state machine, events, auditee gate, My assignments) | Manager delegates; auditee answers only their items | P2 |
| F-14 | **Applied controls** (reusable across audits & risks, quadrant, overdue, to-do, duplicate) | One control satisfies many requirements | P2 |
| F-15 | **Gap → remediation** (create control from non-compliant RA or risk scenario) | Turns findings into actions in one click | P2 / P3 |
| F-16 | **Evidence vault** (evidence + immutable revisions, private files, MIME/size checks, secure download, expiry) | Proof stored safely and versioned | P2 |
| F-17 | **Assets** (primary/supporting hierarchy, no cycles, security & DR objectives, display scale) | Model what is protected | P3 |
| F-18 | **Risk assessments & scenarios** (matrix-based levels, inherent/current/residual, treatment, warning) | Rate and treat risks | P3 |
| F-19 | **Risk heatmaps** (current & residual, click-to-filter, legend) | Visualize risk posture | P3 |
| F-20 | **Vulnerabilities & threats** | Link technical weaknesses to risk | P3 |
| F-21 | **Analytics dashboard** (server-computed, scoped, every card drills down) | Honest, scoped posture overview | P3 |
| F-22 | **Demo data & onboarding** (seed command, first-run wizard, load demo button) | Evaluate in minutes | P1 (wizard) / P3 (full seed) |
| F-23 | **Deployment & hardening** (compose, Caddy, headers, hardened containers, Makefile, README) | Self-host securely | P1 |
| F-24 | **Accessibility & responsive** (WCAG 2.1 AA, keyboard, 360/768/1280) | Usable by everyone | P1 shell, P3 pass |

## 2. Requirements Traceability Matrix (RTM)

Legend for design columns: **LG** = 05-Logic-Gates, **DFD** = 04-DFD, **SEQ** = 03-Architecture sequence diagrams. Automated suites are defined in 09-Test-Strategy.

| Feature | Requirements | Spec | Design | Automated tests | UAT | Phase |
|---|---|---|---|---|---|---|
| F-01 | FR-AUTH-01…10, FR-AUTH-12, NFR-SEC-01, NFR-SEC-04 | §4.1, §8.1–8.3 | SEQ-01 login, SEQ-02 proxy, DFD-1 P1.0, LG-01, LG-02 | AT-AUTH-LOGIN, AT-AUTH-THROTTLE, AT-AUTH-FIRSTRUN, AT-FE-HOOKS, AT-FE-PROXY-CSRF, E2E-1 | UAT-AUTH-01…09, UAT-AUTH-12 | P1 |
| F-02 | FR-AUTH-11 | §6.1, §4.1.8 | DFD-1 P1.0 | AT-AUTH-PAT | UAT-AUTH-10, UAT-AUTH-11 | P1 |
| F-03 | FR-IAM-01…04, FR-IAM-18, NFR-UX-02 | §6.1, §11.2 | DFD-2.1, ERD | AT-IAM-FOLDER, AT-IAM-CASCADE | UAT-ORG-01…05 | P1 |
| F-04 | FR-IAM-05…09 | §6.1, §6.2 | ERD, LG-03 | AT-IAM-GROUPS, AT-IAM-ROLEMATRIX | UAT-ORG-06…10 | P1 |
| F-05 | FR-IAM-10…17, NFR-SEC-08 | §6.2, §6.3, §7.11 | DFD-2.1, LG-03, LG-04, LG-05, LG-06 | **AT-IAM-ORACLE**, **AT-IAM-ROLEMATRIX**, AT-IAM-LINKS, AT-IAM-CREATE, AT-IAM-MOVE, AT-IAM-SCOPEFIELD, E2E-5 | UAT-RBAC-01…08 | P1 |
| F-06 | FR-UI-01, FR-UI-02, FR-UI-06, NFR-I18N-01 | §11.1 | Component view | AT-FE-NAV, AT-FE-I18N | UAT-UI-01…05 | P1 |
| F-07 | FR-UI-03, FR-PLT-06…08, FR-RPT-03, NFR-UX-01, NFR-UX-03 | §9.1, §9.4, §11.2 | Component view | AT-FE-CRUD, AT-API-CONTRACT, AT-API-CHOICES | UAT-UI-06…09 | P1 |
| F-08 | FR-PLT-01…05, FR-PLT-09 | §5, §6.8, §8.11 | DFD-1 P9.0 | AT-PLT-HEALTH, AT-PLT-AUDITLOG, AT-PLT-LABELS, AT-PLT-FLAGS, AT-PLT-REFID-CONCURRENCY, AT-API-SCHEMA | UAT-PLT-01…06 | P1 |
| F-09 | FR-LIB-01…08, FR-LIB-11, FR-LIB-12 | §6.4, §7.8, App. B | DFD-2.2, LG-07, SEQ-03 | AT-LIB-LOAD, AT-LIB-SCHEMA, AT-LIB-VERSION, AT-LIB-DEPS, AT-LIB-UNLOAD, AT-LIB-READONLY | UAT-LIB-01…08 | P2 |
| F-10 | FR-LIB-09, FR-LIB-10, FR-LIB-07 | §6.4, §9.2 | ERD | AT-LIB-TREE, AT-LIB-I18N | UAT-LIB-09, UAT-LIB-10 | P2 |
| F-11 | FR-CMP-01…04, FR-CMP-06…11 | §6.5, §7.1–7.5, §7.7 | DFD-2.3, LG-08, LG-09, LG-10, LG-11 | AT-CMP-CREATE, AT-CMP-IG, AT-CMP-BASELINE, AT-CMP-METRICS, AT-CMP-DONE, AT-CMP-LOCK, AT-CMP-EXPORT | UAT-CMP-01…10 | P2 |
| F-12 | FR-CMP-05, FR-CMP-12, FR-UI-04 | §6.5, §11.3.3 | LG-12 | AT-CMP-RA-VALIDATION, AT-FE-RAPANEL | UAT-CMP-11…15 | P2 |
| F-13 | FR-ASG-01…10 | §6.5, §7.6 | DFD-2.4, LG-04, **LG-13 state machine**, SEQ-04 | **AT-WF-STATEMACHINE**, AT-WF-SUBMIT-GAPS, AT-WF-AUDITEE-GATE, AT-WF-OVERLAP, E2E-2 | UAT-ASG-01…12 | P2 |
| F-14 | FR-CTL-01…06 | §6.6, §7.9, §1.2 | LG-14, LG-15 | AT-CTL-CRUD, AT-CTL-QUADRANT, AT-CTL-OVERDUE, AT-CTL-REUSE | UAT-CTL-01…07 | P2 |
| F-15 | FR-CMP-13, FR-RSK-06 | §7.10 | DFD-2.3, SEQ-05 | AT-CMP-GAP2CTL, AT-RSK-GAP2CTL, E2E-3 | UAT-CTL-08, UAT-RSK-08 | P2/P3 |
| F-16 | FR-EVD-01…05 | §6.6, §8.7 | DFD-2.5, LG-16, LG-17, SEQ-06 | AT-FILES-MIME, AT-FILES-POLYGLOT, AT-FILES-SIZE, AT-FILES-DOWNLOAD, AT-EVD-REVISION, E2E-6 | UAT-EVD-01…08 | P2 |
| F-17 | FR-AST-01…05 | §6.7 | LG-18, LG-19 | AT-AST-CYCLE, AT-AST-DRO, AT-AST-OBJECTIVES | UAT-AST-01…06 | P3 |
| F-18 | FR-RSK-01…04, FR-RSK-07 | §6.7, §7.8 | DFD-2.6, LG-20 | AT-RSK-LEVEL-ALLCELLS, AT-RSK-RANGE, AT-RSK-WARNING, AT-RSK-IMMUTABLE | UAT-RSK-01…07 | P3 |
| F-19 | FR-RSK-05, FR-UI-04 | §9.2, §11.3.6–7 | LG-20 | AT-RSK-MATRIX-API, AT-FE-RISKPREVIEW (shared fixtures), E2E-4 | UAT-RSK-09, UAT-RSK-10 | P3 |
| F-20 | FR-RSK-07, FR-LIB-10 | §6.7 | ERD | AT-RSK-VULN | UAT-RSK-11 | P3 |
| F-21 | FR-RPT-01, FR-RPT-02 | §12 | DFD-2.7, LG-21 | **AT-RPT-SCOPED-NUMBERS** (two users) | UAT-RPT-01…06 | P3 |
| F-22 | FR-PLT-10, FR-LIB-11, FR-UI-04 | §13, §11.3.1 | — | AT-SEED-IDEMPOTENT, E2E-1 | UAT-ONB-01…03 | P1/P3 |
| F-23 | NFR-SEC-03, 05, 06, 07, NFR-OPS-01…03 | §8.8–8.13, §15 | Deployment view | AT-SEC-HEADERS, CI checks (gitleaks, audit, compose lint) | UAT-OPS-01…04 | P1 |
| F-24 | NFR-A11Y-01, 02, NFR-UX-04 | §11.4 | — | AT-A11Y-AXE (light+dark), viewport snapshots | UAT-A11Y-01…04 | P1/P3 |

## 3. Feature ↔ persona alignment

| Feature | P1 Admin | P2 Manager | P3 Analyst | P4 Approver | P5 Reader | P6 Auditee |
|---|---|---|---|---|---|---|
| F-01/02 Sign-in, PATs | ● | ● | ● | ● | ● | ● |
| F-03 Domains/perimeters | ● manage | ◐ edit own domain, manage perimeters | ◐ perimeters | ○ view | ○ view | ○ view |
| F-04 Users/groups/roles | ● | ◐ groups/assignments in own domain | ○ | — | — | — |
| F-09 Libraries | ● import/unload | ○ | ○ | ○ | ○ | ○ |
| F-11/12 Audits, RA panel | ● | ● | ● | ○ | ○ | ◐ assigned only |
| F-13 Assignments | ● | ● transitions | ● transitions | ○ | ○ | ◐ own + submit |
| F-14/15 Controls, gap→control | ● | ● | ● | ○ | ○ | ○ |
| F-16 Evidence | ● | ● | ● | ○ | ○ | ◐ add on assigned items |
| F-17–20 Assets & risk | ● | ● | ● | ○ | ○ | — |
| F-21 Analytics | ● | ● | ● | ● | ● | ◐ (assignments card) |
| F-08 Settings / audit log | ● | ○ settings view | ○ | ○ | ○ | ○ |

● full · ◐ partial / conditional · ○ view only · — no access

## 4. Coverage check (every MUST requirement has a home)

| Area | MUST reqs | Mapped to feature | Unmapped |
|---|---|---|---|
| AUTH | 12 | 12 | 0 |
| IAM | 18 | 18 | 0 |
| LIB | 12 | 12 | 0 |
| CMP | 13 | 13 | 0 |
| ASG | 10 | 10 | 0 |
| CTL / EVD | 11 | 11 | 0 |
| AST / RSK | 12 | 12 | 0 |
| RPT | 3 | 3 | 0 |
| PLT | 10 | 10 | 0 |
| UI | 7 | 7 | 0 |
| NFR (all) | 25 | 25 (17 via features F-01/F-05/F-07/F-23/F-24; NFR-SEC-02, NFR-QLT-01…03, NFR-PRF-01, NFR-LIC-01…03 via CI gates in 09-Test-Strategy §6) | 0 |

The RTM is maintained in this file. When a requirement changes, update its row, its LG (if any), its tests and its UAT case in the same pull request.
