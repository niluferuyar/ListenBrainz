# 03 — Information Architecture

## Narrative Backbone

Keep the analytical progression visible: initial business questions and assumption → data scope → completed gaps → final incomplete intervals and pre-final activity → evaluation of what can be inferred → decision to discontinue unsupported churn analysis.

The original business questions concern monthly churn, reasons for breaks and returns, engagement and prevention. Present them as the investigation's questions, not as questions the analysis successfully answered. Readers should understand both the descriptive findings and why those findings do not justify platform-churn conclusions.

## Unified 5-Tab App (`index.html` & `assets/interactive/index.html`)

The published app opens on **Dashboard** and progresses through five tabs in the floating header menu bar:

1. **Dashboard** *(default landing tab)* — concise finding banner + frozen 4-KPI strip (`2,039`, `1 day`, `18.7%`, `8 days`), 2-column **Completed Breaks & Returns** + **Final Inactivity at Cutoff** (`90-Day Intervals` / `Cumulative Distribution` switch + Enlarge modal), **Explore Selected User Profiles** (6-column table with expandable inline rows), and collapsible **Data Coverage & Methodology** drawer.
2. **Data Overview** (Step 1) — archive coverage, exclusions, annual records & distinct users charts, and filterable 18-year table (6 rows visible when collapsed).
3. **Inactivity & Returns** (Step 2) — habitual median gaps (`2.1`), extended breaks & returns interactive slider/chart (`2.2`), and longest completed gaps & basis for Step 3 (`2.3`).
4. **Final Inactivity** (Step 3) — 3-column KPI strip (`2,039`, `8 days`, `171 days`), side-by-side ECDF + 90-day interval chart (`3.1`), 8-column **Interactive User Profile Explorer** (`3.2`, quick filters + outer orange column frame + sticky expanded header), and **Combined Evaluation** (`Long listening breaks do not establish churn`: Step 2 horizontal cohort bars linked to Step 3 animated proportional circles).
5. **Conclusion** — decision-first stacked full-width layout (no KPI band): **Analytical Decision** (`Discontinue unsupported churn analysis`) → **Original Research Questions** → **Key Takeaway** → **Proposed Future Evidence** (`submission-time provenance`).

The **Project Brief** hexagonal modal is triggered exclusively from the **Project Brief** button on the right of the tab bar (never auto-opened on load).

## Standalone Dashboard (`assets/interactive/dashboard.html`)

Maintains the same executive overview layout as the Dashboard tab for standalone sharing, with a **Full Case Study** link back to `./index.html`, floating header card, frozen finding banner + 4-KPI strip, and synced `lb_theme` preference.

## Reading and Detail

Keep scope, denominator and material limitations near the chart or metric they qualify. Methodology details may use disclosure or an adjacent method section, but readers must not need to open a tooltip to avoid a misleading interpretation.

Use a short takeaway after major charts. Avoid repeating every annotated percentile in titles, captions and summary lines. Retain an overall explanation of completed-gap selection and final-interval censoring at the point it informs the investigation.

Profile tables illustrate individual histories; they should not dominate the opening summary or appear to validate a population-wide predictive claim. Keep exploratory controls close to their affected content.

## README and Detailed Documentation

The README serves a reader who may never open the app. Retain the project overview, business questions, scope rationale, key evidence and conclusion. Detailed SQL and methodology belong in linked documents, with descriptive links and sufficient context to interpret each embedded image.

Use consistent image widths where appropriate, while preserving readability for charts with different aspect ratios. Keep prose captions outside chart images and avoid copy-pasting the entire chart annotation block below each image.

## Structural Acceptance

- Each navigation destination exists and retains its content.
- A reader can identify period, cohort and analytical question before interpreting a figure.
- The transition from completed gaps to final inactivity is explained.
- The conclusion is available in each presentation context that needs a self-contained account.
- Narrow layouts preserve reading order and all required destinations.

Related: [Project Context](01-project-context.md), [Visual System](04-visual-system.md), [Content](07-content-and-analytical-storytelling.md).
