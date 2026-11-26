# 01 — Project Context and Source Map

## Project Identity

This portfolio investigates whether historical recorded listening activity can support behavioural churn analysis. Its value includes recognising when the evidence does not support the original business questions. The intended presentation is professional, readable and analytical, with the reasoning visible alongside results.

The repository was inspected on 24 November 2026. This package records a baseline, not a guarantee that the implementation will remain unchanged. It contains instructions, not copies of the datasets, personal profiles or application.

## Surfaces: Identify Before Editing

| Surface | Repository path | Observed characteristics |
|---|---|---|
| Narrative case study | `assets/interactive/index.html` | Four analytical-stage tabs; dark navy/cyan/teal/amber; embedded styles and application logic |
| v2 dashboard | `assets/interactive/v2/index.html` | Three tabs, scope selector, theme toggle, extra metrics and profile exploration; inspected role switch is scheduled for removal |
| v2 behaviour | `assets/interactive/v2/app.js` | Data loading, state, renderers and exports |
| v2 shared shell | `assets/interactive/v2/shell.css`, `shell.js` | Tokens, theme, formatting, tabs, utilities and popovers |
| v2 components | `assets/interactive/v2/styles.css` | Page grids, chart areas, tables and controls |
| Standalone widget | `assets/interactive/inactivity_gaps_chart.html` | Separate interactive chart; inspect its own styles and behaviour |
| GitHub presentation | `README.md`, `docs/`, `assets/figures/` | Markdown narrative plus standalone SVG/PNG assets |

The approved application target is V1 (`assets/interactive/index.html`). V2 supplies the visual reference and dark/light theme system; it does not replace V1's narrative structure. For this adaptation, no further version choice is needed. Keep the existing V1 entry point working; do not redirect it to V2 or create a third app unless explicitly requested.

## Approved Visual Adaptation

Apply V2's visual language to V1: typography, spacing, surfaces, cards, borders, navigation appearance, table and control styling, hover/selected/focus states, and dark/light themes. V1 owns the four-stage analytical sequence, content and existing exploration features. V2's page composition, perspectives and extra dashboard machinery are not part of the approved transfer.

Read V2's current `shell.css`, `styles.css` and relevant theme helpers as visual references; port only the required styling and behaviour. Review dependencies before sharing assets, since blindly loading V2's app scripts can alter tabs, data paths and state. The skill update records this requirement; implementation remains a later Antigravity task.

## Updated Interface Requirements

The user has requested a unified view without Product Lead / Data Analyst controls, and removal of the header “Data through 31 Dec 2017” badge. The original implementation snapshot may still contain these elements until the app is changed. Do not restore them when applying the skill. Preserve the Hide usernames control and the analytical cutoff in the methodology. See [Components and Interactions](06-components-and-interactions.md).

## Evidence and Data Lineage

| Source | Role | Limitation |
|---|---|---|
| `sql/01_yearly_record_counts.sql` | Annual scope queries | Query text is not proof of a recent execution |
| `sql/02_inactivity_gap_summary_stats.sql` | Completed-gap methodology | Verify query cohort and percentile method before reuse |
| `sql/03_users_inactive_90plus_days.sql` | User investigation query | Its filename does not establish an approved churn threshold |
| `sql/04_step3_final_inactivity_analysis.sql` | Final inactivity and profile definitions | Contains `CREATE OR REPLACE TABLE`; reading it does not authorise execution |
| `data/yearly_record_counts_full_1970_2018.csv` | Annual archive records and users | Annual distinct counts cannot be summed to obtain distinct archive users |
| `data/yearly_record_counts_2006_2017.csv` | Scoped annual export | Reconcile with the full export when scope changes |
| `data/inactivity_gap_distribution_1_to_180d.csv` | Gap distribution export | Establish its grain; do not substitute it for a per-user distribution |
| `data/users_inactive_90plus_days.csv` | Selected user export | Not evidence of the complete scoped population |
| `scripts/generate_dashboard_data.py` | Builds the dashboard payload | Combines CSV-derived annual data with embedded analytical summaries, histogram counts and profiles; it does not query BigQuery |
| `assets/interactive/dashboard_data.json` | Shipped dashboard data | Static snapshot with four top-level sections, not a live service |
| `docs/01_data_scope_and_record_counts.md` | Scope explanation | Narrative claims may need independent source verification |
| `docs/02_inactivity_gap_analysis.md` | Completed-gap interpretation | Keep grain and denominator explicit |
| `docs/03_final_inactivity_and_disengagement_analysis.md` | Final inactivity methodology | Compare definitions with Step 3 SQL |

Payload sections are `yearly_counts`, `per_user_percentiles`, `hiatus_incidence` and `step3_profiles`. v2 fetches `../dashboard_data.json` relative to its own folder. Preserve that resolution when changing file structure.

For presentation-only tasks, use the shipped payload for displayed values and SQL/docs for definitions. If payload, CSV, SQL and narrative disagree, report the discrepancy rather than silently patching values. If an analytical correction is requested, trace the relevant value to its original export or query result and update dependent artifacts coherently.

## Earlier Conversation Context

Earlier discussions supplied the Annual Distinct Users chart as the GitHub styling reference and requested improved typography, chart spacing, rounded corners, readable profile tables and transient inspection tooltips. They also proposed a four-stage navigation and palette that now appear in the narrative app.

Those conversations are context, not independent evidence that metrics were recomputed or suggested changes were approved. In particular, the newer v2 source has different navigation and tokens. Current implementation details take precedence over a historical styling estimate unless the user requests that earlier design.

## Local Preview

The repository includes `scripts/serve_dashboard.py` and `scripts/serve_dashboard_v2.py`. Inspect the selected script before use. The inspected v2 server serves the repository root on loopback, uses port 8081 by default and redirects `/` to `/assets/interactive/v2/index.html`; `PORT` can override its port.

A static preview does not run BigQuery or refresh the data. Do not describe opening the page as a fresh analytical validation. Existing source comments refer to `metrics-dashboard-ux`; those comments do not establish that this older skill is available or required.

Related: [Analytical Contract](02-analytical-contract.md), [Visual System](04-visual-system.md), [Acceptance and Verification](08-acceptance-and-verification.md).
