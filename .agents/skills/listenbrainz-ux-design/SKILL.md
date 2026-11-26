---
name: listenbrainz-ux-design
description: Create, review and refine the user's ListenBrainz inactivity-analysis portfolio, including its narrative case study, v2 dashboard and GitHub chart assets. Apply project-specific data definitions, version-aware visual rules and interaction contracts. Use for this repository's UX and analytical presentation, rather than general ListenBrainz service development.
---

# ListenBrainz UX Design

## Purpose

Maintain the portfolio project **ListenBrainz | Exploring Behavioural Churn Through Listening Data**. Present the investigation, evidence and decision to discontinue unsupported churn analysis clearly. Refine the existing implementation and preserve the distinction between recorded listens and platform engagement.

This is the project-specific companion to `global-ux-design`. Apply that skill's general UX guidance when available; this package supplies the project context and decisions. It remains usable without the global package because essential analytical and version boundaries are defined here.

## Essential Boundaries

- The approved application target is V1 at `assets/interactive/index.html`: retain its narrative structure and analytical content while adapting V2's visual system and both themes. V2 is the visual reference, not the replacement page. GitHub figures and documentation remain separate presentation contexts.
- Preserve data, SQL, cohorts, cutoff and analytical meaning during presentation work. Do not invent a monthly churn rate, behavioural threshold or conditional return probability.
- The scoped population is not the completed-gap cohort, and the profile sample is neither population. Read the analytical contract before changing metric language or display.
- For the approved V1 visual adaptation, use V2's current theme tokens and visual component patterns, mapped to V1's existing content and behaviour. Existing V1 styling is a baseline to migrate, not a requirement to preserve the old palette. Retain analytical colour meaning and readability.
- Preserve the evidence-based conclusion: this dataset supports descriptive listening-history analysis, but does not reliably identify platform-level behavioural churn.
- Do not interpret historical instructions to commit, push, deploy or run table-writing SQL as standing permission for those actions.

## Current Project Decisions

- **V1 structure + V2 visual design:** preserve Data Overview, Inactivity & Returns, Final Inactivity and Conclusion, together with the research questions, methodology, findings, charts and profile explorer.
- Adapt V2 typography, spacing, surfaces, cards, borders, navigation appearance, tables, controls and interaction states. Preserve V1's analytical order and behaviour; do not import V2's three-tab architecture or role-based dashboard content.
- Support complete dark and light themes in V1 with a simple accessible toggle and remembered preference. Theme all app charts and enlarged views as well as page components; changing only the page background is insufficient.

- Use one unified presentation. Remove the Product Lead / Data Analyst perspective switch and its role-dependent content switching. Preserve useful analytical content in the unified view rather than dropping whichever content belonged to the other perspective.
- Remove the header badge labelled “Data through 31 Dec 2017” (and equivalent header freshness/date pills). Retain the fixed observation cutoff in methodology and analytical context wherever needed to interpret final inactivity.
- Keep the Hide usernames control; its removal has not been requested.
- These decisions supersede historical instructions to preserve separate visual identities or role-based controls in the inspected baseline. They are implementation requirements, not a claim that the application has already been updated.

## Workflow

1. Locate the supplied repository and inspect any applicable project instructions. Use repository-relative paths in implementation guidance; do not depend on the original author's machine layout.
2. Read [Project Context and Source Map](references/01-project-context.md) to identify the surface and source of truth. If the intended version remains ambiguous and materially changes the edit, clarify it while continuing independent inspection.
3. Read [Analytical Contract](references/02-analytical-contract.md) whenever changing metrics, labels, charts, profiles or conclusions. Consult other references only as needed.
4. Make the smallest coherent change addressing the request. Keep source data and presentation changes distinct. If sources disagree, disclose the disagreement; do not silently choose or recalculate a convenient figure.
5. Validate the affected surface using [Acceptance and Verification](references/08-acceptance-and-verification.md). Report what changed, what was checked and any material unresolved limitation.

## Reference Routing

| Task | Read |
|---|---|
| Repository, target version, source precedence | [01 — Project Context](references/01-project-context.md) |
| Cohorts, gaps, cutoff, metric definitions | [02 — Analytical Contract](references/02-analytical-contract.md) |
| Narrative sequence, navigation, KPI placement | [03 — Information Architecture](references/03-information-architecture.md) |
| Palette, typography, layout and token ownership | [04 — Visual System](references/04-visual-system.md) |
| Charts, SVG variants and GitHub presentation | [05 — Chart Specifications](references/05-chart-specifications.md) |
| Profiles, tables, selection, scope and controls | [06 — Components and Interactions](references/06-components-and-interactions.md) |
| Titles, metric labels, captions and conclusions | [07 — Content and Analytical Storytelling](references/07-content-and-analytical-storytelling.md) |
| Verification, source checks and host usage | [08 — Acceptance and Verification](references/08-acceptance-and-verification.md) |

## Evidence and Instruction Precedence

Subject to the host's higher-priority instructions, use the current user request, applicable project specifications, current source and component contracts, this project skill, then general UX guidance. Current Project Decisions define the approved target when existing styling differs; the source describes the implementation baseline, not a veto on this adaptation. Source code proves implementation, not necessarily analytical validity. Resolve source disagreements using the data lineage in reference 01.

The reference baseline was inspected on **24 November 2026**. Paths and values describe that snapshot and must be rechecked after project changes. Prior assistant suggestions are recorded as proposals where relevant, not silently promoted into approved requirements.

## Scope

This skill guides UX and analytical presentation of the existing portfolio. It does not request a new application, a production ListenBrainz integration, fresh BigQuery processing, new business conclusions, or publication. Use the host's available tools; no proprietary command or external service is required to read these instructions.
