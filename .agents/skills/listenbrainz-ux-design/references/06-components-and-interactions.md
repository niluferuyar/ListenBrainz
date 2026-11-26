# 06 — Components and Interactions

## Approved V1 Component Adaptation

Use V2's surface, border, typography, spacing and interaction treatments for the existing V1 KPI cards, four tabs, chart cards, threshold slider, tables, profile spotlight, search/filter controls and overlays. Port the required styling or a deliberate shared layer; do not load V2's application renderers wholesale into V1.

Keep V1's values, field mappings, year filter, threshold selection and profile explorer working. Add a simple dark/light toggle with the behaviour defined in [Visual System](04-visual-system.md). Preserve the Hide usernames feature where present; if exposing the existing V2 display feature in V1, apply it consistently to visible profile surfaces without claiming the underlying data is anonymised. Do not add unrelated V2 dashboard controls.

The role switch and header date badge must remain absent from the adapted V1. Importing shell styles/helpers must not recreate those controls or make old stored role preferences alter the unified view.

## Stable Component Boundaries

Inspect the target version before changing a shared component. The narrative app keeps much of its implementation in one HTML file; v2 separates shell helpers, app renderers and styles. Preserve those structures for narrow changes. Do not introduce a framework or new dependency solely to apply these specifications.

## KPI and Summary Components

Each metric needs its name, value, unit and appropriate scope or denominator. Display primary values prominently and supporting statistics more quietly without hiding them through low contrast. Keep zero distinct from unavailable data.

The v2 executive panels and metric drawer are not a requirement for the narrative app. If a drawer hides extra metrics, its trigger must expose expanded state. Do not hide the key cohort qualification or conclusion inside the drawer. The requested design has one unified view without Product Lead / Data Analyst choices. Preserve the underlying evidence and useful content when consolidating the former perspectives.

Do not implement an operational “churn alert” from a descriptive inactivity value. Rules-engine suggestions in v2 must remain recommendations or findings, not validated causal explanations or live interventions.

## Profile Table Contract

The shipped profile explorer is a set of 50 representative records. Search, filtering and sorting operate on that sample. A count such as “12 shown” must not imply a query of all 2,039 users. The top-ten transposed table is a particular sample ranked by final inactivity, not the complete explorer.

| Field | Preferred readable label | Qualification |
|---|---|---|
| `user_name` | User | Preserve identifier mapping; hide when the display setting requires it |
| `first_active_date` / `last_active_date` | First / Last Active Date | Within observed scoped history |
| `total_active_days` | Total Active Days | Unique active UTC dates |
| `total_listen_events` | Total Listening Events | Events, not unique active days |
| `final_inactive_days` | Final Inactivity (days) | Through 31 December 2017, not through today |
| `previous_gap_1..3` | Previous Gap 1–3 (days) | Most recent positive completed gaps, in reverse chronology |
| `active_days_per_month_1..3` | Active Days — Window 1–3 | Consecutive 30-day windows ending at the last active date |

If retaining “Month 1–3” for consistency, add an explicit nearby explanation of the windows. Renaming a display label must not change the field key, order or calculation. Dates and numbers should be readable without code styling on every cell. Align numbers consistently and use tabular figures.

For the top-ten transposed view, keep metric labels sticky during horizontal scrolling and user headings visible when appropriate. Highlight final inactivity subtly; preserve all ten records and ranking. Local scrolling must not force whole-page overflow. Use meaningful row and column headers rather than only visual alignment.

## Nulls, Sorting and Selection

Display null as an em dash with an available explanation; keep actual zero as 0. Do not fill missing prior gaps or incomplete observation windows with zero. A CSV export can represent null as an empty field, provided its interpretation is documented and zeros remain intact.

Sort controls must expose direction, handle ties consistently and keep null behaviour deliberate. Clicking an information control must not also sort its parent header. Avoid nested buttons when extending the current sortable-header markup.

Profile selection should show the intended record without changing underlying values. Keep an equivalent keyboard activation path for click-selectable rows, or offer an explicit action. If filters remove the selected profile, clear or visibly reconcile the spotlight. Re-rendering must not unexpectedly discard focus.

## Name Hiding and Exports

v2 stores a hide-names preference and supports `hide_names=1` in the URL. The setting is a display feature, not anonymisation of the payload. Do not promise that underlying usernames are absent or irreversible.

Inspect headings, tables, spotlight details, tooltips, accessible names and exports when changing name-hiding behaviour. The current search may still match underlying usernames even while display names are hidden; do not claim otherwise without changing and verifying it. If the task requires stronger privacy, specify search and export behaviour explicitly rather than assuming the toggle provides it.

Keep sample identities out of this skill's examples where not needed. Use a generic example user for future demonstrations. An export must say whether it covers visible filtered rows, the full sample or another scope, and preserve units and window definitions.

## Scope and Theme Controls

The v2 scope selector distinguishes 2006–2017 from 1970–2018. Scoped-only analyses show an unavailable state in full mode; a placeholder must not become zero or a fabricated full-archive statistic. Switching scope should update titles, counts, chart content and export context coherently.

Theme changes redraw charts with the correct token values. Ensure foreground text, axes, focus indicators and selected marks remain legible. Removing the perspective switch must preserve meaningful chart and profile selection. Stored role preferences must no longer change visible content or styling in the unified view.

## Header Simplification

Remove the Product Lead / Data Analyst switch and the header badge “Data through 31 Dec 2017”, including equivalent header freshness/date pills. Remove their event bindings or rendering calls where appropriate so they are not recreated on load or redraw. Keep unrelated scope, theme and Hide usernames controls working.

The date badge is not a scope-selection tab. Removing it does not change the observation cutoff or remove all date references. Keep the 31 December 2017 cutoff in methodology and in chart/table context when needed for correct interpretation.

Consolidate any useful content previously separated by role into one coherent view. Do not silently choose one role and discard the other's necessary content. Remove dependence on stored role preferences; retained styling tokens may be mapped to a fixed project treatment after checking their consumers.

## Tooltips, Popovers and Tabs

Transient chart inspection should dismiss when pointer inspection ends, while selected results remain in a summary. Add focus/touch alternatives without making every selected mark display a permanent tooltip. Clamp overlays to the viewport and avoid obscuring important marks.

Information popovers need a useful name, dismissal and keyboard path. Tabs need selected state, panel relationships and an appropriate keyboard model. Current markup and helpers are implementation evidence, not proof that every accessibility behaviour is complete. Verify before claiming compliance.

## Loading, Failure and Empty Views

The dashboard fetches a static JSON file. Loading means file retrieval, not a live data refresh. A failed fetch should show an actionable error or retry; it must not silently display zero metrics. A filtered-empty table is different from a failed payload or a metric unavailable for full scope.

Preserve entered search and valid context where practical. Do not allow duplicate handlers or stale state after theme, scope and other relevant re-renders. Work within existing state objects rather than maintaining a second disconnected selection model.

Related: [Analytical Contract](02-analytical-contract.md), [Chart Specifications](05-chart-specifications.md), [Acceptance and Verification](08-acceptance-and-verification.md).
