# 12 — UI Design Baseline (approved 2026-12-21)

Approved by the product owner from the frontend mockups (10 boards: sign-in, dashboard, applied controls, audit detail, assignments, my assignments on a phone, risk assessment, scenario editor, libraries, palette & menu). This page is the binding reference for `navData.ts` and the Tailwind theme (OQ-20).

## Navigation (sidebar, top to bottom)

| Group | Items | Visible to |
|---|---|---|
| Workspace | Dashboard · My assignments (open-item count) | Dashboard: all but auditee · My assignments: users with assignments |
| Compliance | Audits · Assignments · Evidence | roles with `view_<model>` |
| Risk | Risk assessments · Risk scenarios · Vulnerabilities | roles with `view_<model>` |
| Controls & assets | Applied controls · Assets | roles with `view_<model>` |
| Catalog | Libraries · Frameworks · Reference controls · Threats · Risk matrices | everyone but auditee |
| Administration (pinned to bottom) | Domains · Perimeters · Users & groups · Roles & access | administrators |
| Footer | Settings · Help & docs | everyone |

- Search box (Ctrl K) at the top of the sidebar.
- Dense work screens (audit detail, risk assessment, scenario editor, assignments, libraries) use the collapsed 72 px icon rail: same order; Catalog and Administration collapse to one icon each.
- Visibility rule is LG-23: the UI hides what the API would refuse; auditees see only My assignments.

## Palette "Clear Blue"

| Token | Hex | Use |
|---|---|---|
| primary | `#2563EB` | buttons, links, focus, selected nav icon |
| primary-hover | `#1D4ED8` | hover, selected nav text |
| primary-subtle | `#EFF6FF` | selected nav item, info chips |
| accent-teal | `#0D9488` | "Submitted" chip (`#0F766E` on `#F0FDFA`) |
| logo | `static/brand/logo.png` | the wordmark (sidebar, sign-in pages); dark scheme: `logo-dark.png`, navy lifted to light blue. Favicons are the wordmark's "X". |
| text | `#0F172A` | body text |
| text-muted | `#475569` | secondary text (≥ 4.5:1 on white and page) |
| border-input | `#CBD5E1` | form controls |
| border | `#E2E8F0` | cards, tables, sidebar edge |
| page | `#F8FAFC` | app background |
| surface | `#FFFFFF` | cards, sidebar, top bar |

Status and risk colours are unchanged (Low `#DCFCE7/#166534`, Medium `#FEF9C3/#854D0E`, High `#FFEDD5/#9A3412`, Critical `#FEE2E2/#991B1B`) and are always paired with a text label (NFR-A11Y-02).

Type: Space Grotesk for headings, Inter for everything else. Dark theme is still to be derived from these tokens in Phase 1 (task 1.7).
