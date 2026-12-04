---
name: listenbrainz-ux-design
description: Maintain and refine the published ListenBrainz inactivity-analysis portfolio, including its unified interactive app (Dashboard + narrative case study), standalone executive dashboard, and GitHub README chart assets. Apply project-specific data definitions, visual rules and interaction contracts. Use for this repository's UX and analytical presentation, rather than general ListenBrainz service development.
---

# ListenBrainz UX Design

## Purpose

Maintain the published portfolio project **ListenBrainz | Exploring Behavioural Churn Through Listening Data** (live at `https://niluferuyar.github.io/ListenBrainz/`). Present the investigation, verified evidence and decision to discontinue unsupported churn analysis clearly, preserving the distinction between recorded listens and platform engagement.

This is the project-specific companion to `global-ux-design`. Apply that skill's general UX guidance when available; this package supplies the project context, verified baselines and shipped design decisions.

## Essential Boundaries

- **Primary published surfaces:**
  - Root `index.html` (served directly at `https://niluferuyar.github.io/ListenBrainz/`) and `assets/interactive/index.html` (source copy with local relative paths). When editing the main interactive app, keep both files in sync (only the 4 relative asset paths differ: `listenbrainz_logo.png`, `dashboard_data.json`, `figures/`, and `dashboard.html`).
  - `assets/interactive/dashboard.html` — standalone executive overview dashboard sharing `assets/interactive/dashboard_data.json` and the `lb_theme` Dark/Light localStorage key.
  - `README.md`, `docs/`, and `assets/figures/*_modal.svg` — GitHub presentation context.
- Preserve data, SQL, cohorts, cutoff (`31 December 2017`) and analytical meaning during presentation work. Do not invent a monthly churn rate, behavioural threshold or conditional return probability.
- Keep populations strictly distinct: full archive (`2,684` users / `146,914,257` records), scoped 2006–2017 (`2,039` users / `138,695,873` records), positive completed-gap cohort (`1,972` eligible users), and the `50` curated illustrative profiles.
- Preserve the evidence-based conclusion: historical listening records describe activity, breaks and returns, but do not reliably establish platform-level behavioural churn.
- Do not run table-writing SQL (`CREATE OR REPLACE TABLE`), commit, push or deploy without explicit user authorization.

## Shipped Project Architecture (Finalized 3 December 2026)

- **Unified 5-tab application (`index.html` & `assets/interactive/index.html`):**
  1. **Dashboard** *(default landing tab)* — concise finding banner + frozen 4-KPI strip on desktop, 2-column **Completed Breaks & Returns** (interactive slider/bar chart) + **Final Inactivity at Cutoff** (`90-Day Intervals` / `Cumulative Distribution` switch + Enlarge modal), **Explore Selected User Profiles** (6-column table with expandable inline detail rows synced to the Final Inactivity chart), and collapsible **Data Coverage & Methodology** drawer.
  2. **Data Overview** (Step 1) — archive coverage, exclusions, yearly volume & distinct users charts, and filterable 18-year table (`max-height: 346px`, 6 clean rows when collapsed).
  3. **Inactivity & Returns** (Step 2) — habitual median gaps, extended breaks & returns interactive inspector, and longest completed gaps motivating Step 3.
  4. **Final Inactivity** (Step 3) — 3-column KPI strip (`2,039`, `8 days`, `171 days`), side-by-side ECDF + 90-day interval bar chart, 8-column **Interactive User Profile Explorer** (with quick filters, sticky controls + header when expanded, and outer orange column highlight frame), and **Combined Evaluation** (`Long listening breaks do not establish churn`: Step 2 horizontal cohort bars linked to Step 3 animated area-proportional circles).
  5. **Conclusion** — decision-first stacked full-width layout (no KPI band): **Analytical Decision** (`Discontinue unsupported churn analysis`) → **Original Research Questions** → **Key Takeaway** → **Proposed Future Evidence** (`submission-time provenance`).
- **Floating Header & Project Brief Modal:** Floating `1310px` sticky card header (`5px` top gap) with inline project introduction, top-right GitHub/LinkedIn/theme icons, and 5 navigation tabs + **Project Brief** button (`34px` height). The hexagonal Project Brief modal opens on click only (never auto-opens on page load), with flattened top/bottom peaks (`y=70`/`y=930`), `2px` backdrop blur, and light orange CTA.
- **Visual System (Dark & Light Themes):** Shared `lb_theme` localStorage key, `2px` alpha-masked see-through tearable paper perforations on `.kpi-strip` and `.compact-kpi-bar` (with `filter: drop-shadow(...)`), seamless cross-fade docked KPI bar on Steps 1–3 (`1310px` wide, `10px` below header; disabled on Dashboard and Conclusion), and unified rounded bar-chart styling (`rx="5.5"`/`"6"`, dominant stroke, `20–22%` translucent fill).
- **KPI & Copy Conventions:** KPI cards display `Users with a Year or Longer Break` (`18.7%`, `368 of 1,972 eligible users`), while prose and interactive readouts retain exact `18.66%`. Use *"return to recorded listening activity"* and avoid unverified causal claims for individual profiles.
- **GitHub README Figures (`assets/figures/*_modal.svg`):** Dark `#0b1528` rounded cards with `rx="5"`, semi-transparent vertical gradients (`48% → 12%`), `1.2px` crisp outlines, and strict XML syntax (use literal `≥`, never HTML entities like `&ge;`). Includes `combined_step2_step3_modal.svg`.

## Workflow

1. Identify the target surface using [Project Context and Source Map](references/01-project-context.md).
2. Read [Analytical Contract](references/02-analytical-contract.md) whenever changing metrics, labels, charts, profiles or conclusions. Consult other references as needed.
3. Make the smallest coherent edit. If editing `assets/interactive/index.html`, remember to sync root `index.html` (preserving its 4 root-relative asset paths) before any authorized publish.
4. Validate using [Acceptance and Verification](references/08-acceptance-and-verification.md) (including XML validation for any edited `.svg` files). Report what changed, what was checked and any unresolved limitation.

## Reference Routing

| Task | Read |
|---|---|
| Repository, published surfaces, source precedence | [01 — Project Context](references/01-project-context.md) |
| Cohorts, gaps, cutoff, metric definitions | [02 — Analytical Contract](references/02-analytical-contract.md) |
| 5-tab sequence, navigation, KPI placement | [03 — Information Architecture](references/03-information-architecture.md) |
| Palette, typography, floating header, perforated KPIs | [04 — Visual System](references/04-visual-system.md) |
| Interactive charts & GitHub `_modal.svg` specs | [05 — Chart Specifications](references/05-chart-specifications.md) |
| Profiles, tables, selection, filters and modals | [06 — Components and Interactions](references/06-components-and-interactions.md) |
| Titles, metric labels, captions and conclusions | [07 — Content and Analytical Storytelling](references/07-content-and-analytical-storytelling.md) |
| Verification, XML checks and publish checklist | [08 — Acceptance and Verification](references/08-acceptance-and-verification.md) |

## Scope

This skill guides ongoing UX and analytical maintenance of the published portfolio. Baseline verified and finalized on **3 December 2026**.
