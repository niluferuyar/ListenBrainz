# 01 — Project Context and Source Map

## Project Identity

This portfolio investigates whether historical recorded listening activity can support behavioural churn analysis. Its value includes recognising when the evidence does not support the original business questions. The intended presentation is professional, readable and analytical, with the reasoning visible alongside results.

The repository was finalized and published on **3 December 2026** (`https://niluferuyar.github.io/ListenBrainz/`). This package records the shipped portfolio architecture and verified analytical baseline.

## Surfaces: Identify Before Editing

| Surface | Repository path | Shipped characteristics |
|---|---|---|
| Published root app | `index.html` | Served directly at `https://niluferuyar.github.io/ListenBrainz/`; 5 tabs (**Dashboard** landing tab + Data Overview, Inactivity & Returns, Final Inactivity, Conclusion); Dark/Light themes (`lb_theme`); uses root-relative asset paths (`assets/interactive/...`, `assets/figures/...`) |
| Interactive app source | `assets/interactive/index.html` | Mirror of root `index.html` with local relative paths (`listenbrainz_logo.png`, `./dashboard_data.json`, `../figures/`, `./dashboard.html`); keep in sync with root `index.html` on any edit |
| Standalone executive dashboard | `assets/interactive/dashboard.html` | Single-page executive overview with floating header, frozen finding banner + 4-KPI perforated strip, Breaks vs. Final Inactivity row, 50-profile explorer, and Methodology drawer |
| Shipped dataset | `assets/interactive/dashboard_data.json` | Verified BigQuery aggregates & 50 curated illustrative profiles (`yearly_counts`, `per_user_percentiles`, `hiatus_incidence`, `step3_profiles`) |
| GitHub presentation | `README.md`, `docs/`, `assets/figures/*_modal.svg` | Public GitHub narrative synced with final case study, including `combined_step2_step3_modal.svg` |

## Syncing Root `index.html` and `assets/interactive/index.html`

Whenever editing the main 5-tab application in `assets/interactive/index.html`, regenerate root `index.html` with the four root-relative path mappings (`listenbrainz_logo.png` → `assets/interactive/listenbrainz_logo.png`, `../figures/` → `assets/figures/`, `./dashboard_data.json` → `./assets/interactive/dashboard_data.json`, `./dashboard.html` → `./assets/interactive/dashboard.html`) so both local preview and GitHub Pages stay identical.

## Local Preview

Run `python3 scripts/serve_dashboard.py` (port `8080`) to preview both `http://localhost:8080/assets/interactive/index.html` and `http://localhost:8080/assets/interactive/dashboard.html` (or `http://localhost:8080/` for root `index.html`).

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
