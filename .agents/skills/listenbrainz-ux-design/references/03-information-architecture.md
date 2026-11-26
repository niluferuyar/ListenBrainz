# 03 — Information Architecture

## Narrative Backbone

Keep the analytical progression visible: initial business questions and assumption → data scope → completed gaps → final incomplete intervals and pre-final activity → evaluation of what can be inferred → decision to discontinue unsupported churn analysis.

The original business questions concern monthly churn, reasons for breaks and returns, engagement and prevention. Present them as the investigation's questions, not as questions the analysis successfully answered. Readers should understand both the descriptive findings and why those findings do not justify platform-churn conclusions.

## Narrative App

The inspected `assets/interactive/index.html` has four tabs:

1. **Data Overview** — coverage, exclusions, annual records and distinct users.
2. **Inactivity & Returns** — typical completed gaps, extended-gap incidence, maximum completed gaps and the reason to investigate final intervals.
3. **Final Inactivity** — fixed cutoff, incomplete intervals, sample table and representative profile explorer.
4. **Conclusion** — evidence limitations and the decision to stop.

Preserve panel identifiers, navigation wiring and meaningful reading order when changing labels. Do not reintroduce a historical proposed label such as “Completed Gaps” merely to make this package's wording match the interface.

The narrative app uses a four-column KPI strip at wider widths. Preserve all metric meanings and supporting context; reflow cards as width decreases. Earlier discussions suggested moving maximum-gap detail into its relevant section to avoid an orphaned fifth card. Treat that as a layout option when requested, not a mandate to remove a current card.

## Approved Target: V1 Structure with V2 Presentation

Keep the four V1 destinations and their analytical content. Apply V2's navigation treatment to the four existing tabs without changing their labels, panel associations or reading order. Preserve the introduction, questions, assumption, KPI meanings, scope explanation, chart sequence, threshold slider, top-ten table, profile explorer and conclusion.

Adapt V2's visual hierarchy to those roles: its card and table treatments can improve V1 without adding executive hero panels, drawers, rules-engine recommendations or a scope selector merely because they exist in V2. Existing V1 year-table filtering remains local to that table. Importing a theme does not require importing another information architecture.

The following v2 section describes the reference implementation, not the target navigation for the adapted V1.

## v2 Dashboard

The inspected v2 has **Overview**, **Methodology & Scope** and **User Profiles**. Overview combines executive panels, additional metric cards, trend, deep-dive charts and a summary table. Methodology contains scope/exclusion audit and findings. Profiles contains selected user records and inspection.

Replace the Product Lead / Data Analyst perspectives with one unified presentation, as requested by the user. Remove the role-switch controls and role-dependent hiding or switching, while retaining useful analytical content and its qualifications. The scope switch remains a separate control: it changes which metrics are available and does not authorise extrapolating scoped metrics to the full archive. Remove the header data-through badge; keep cutoff information in methodology and relevant analytical context.

Use v2 as a visual reference while keeping its separate page intact unless requested otherwise. The approved change adapts V1's appearance; it does not migrate V1 into v2's three-tab navigation.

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
