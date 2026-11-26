# 08 — Acceptance and Verification

## Proportionate Completion

Verify the outcome requested, including relevant shared effects. A label change needs different checks from a new chart or a navigation migration. Preserve the distinction between source review, rendered inspection, interaction checks and analytical recomputation. Do not claim one on the strength of another.

## Before Editing

- Identify the repository and target surface using [Project Context](01-project-context.md).
- Inspect applicable local instructions and current source; confirm that this baseline still matches.
- Identify affected token/component consumers and data dependencies.
- Establish the visible success condition and any analytical invariants.
- Do not execute `CREATE OR REPLACE TABLE` SQL, refresh data or publish merely to verify styling.

## Core Data and Copy Checks

For relevant tasks, verify:

| Check | Expected invariant |
|---|---|
| Scoped dates | 2006 inclusive through 2017 inclusive |
| Final cutoff | 31 December 2017; not today's date |
| Scoped population | 2,039 in the inspected baseline |
| Positive completed-gap cohort | 1,972 in the inspected baseline |
| Profile collection | 50 selected examples in the shipped payload |
| ≥365-day incidence | 368 / 1,972 → 18.66% after rounding |
| Completed formula | Consecutive active-date difference minus one |
| Final formula | Cutoff minus last active date; no extra subtraction |
| Recent windows | Three adjacent 30-day windows anchored at last activity |
| Missing values | Null remains distinct from genuine zero |
| Distinct users | Annual counts are not summed across years |

Values describe the inspected snapshot, not immutable fixtures. When data changes intentionally, reconcile sources and update this skill's baseline rather than forcing the new data to match old numbers.

Confirm chart titles, tooltips, tables, captions, accessible labels and exports agree. Do not calculate unobserved churn rates or reinterpret incidence as conditional return probability to fill a missing field.

## Surface-Specific Review

### Narrative app

Exercise all affected stage tabs. Confirm KPI reflow, chart modal behaviour where present, threshold selection/slider synchronisation, top-ten table, profile exploration and conclusion access. Check that changing a display label retains its mapping.

### Approved V1 Visual and Theme Adaptation

- Confirm the primary entry point remains `assets/interactive/index.html` with the same four analytical tabs and content sequence. It must not redirect to V2 or substitute V2's three tabs.
- Compare the result against V2's current visual language: typography, spacing, surfaces, cards, borders, tables, controls and hover/selected/focus states. Preserve narrative readability rather than reproducing dashboard density everywhere.
- Review every V1 tab in both dark and light themes at representative wide and narrow widths. Check the top-ten table, profile explorer, local scrolling, selection, null display and tooltip/modal layering.
- Check page and plot backgrounds, axis labels, legends, captions, percentile annotations, bar highlights and enlarged chart views in both themes. Light mode must not leave unadapted dark-only plots inside light cards.
- Verify explicit theme choice persists across reloads, the initial no-preference case works, storage failure is handled proportionately and theme switching preserves active tab, filters, slider/threshold and profile selection.
- Verify keyboard use, visible focus and appropriate contrast in both themes. Check that charts, values, cohorts and the fixed cutoff retain their analytical meaning.
- Confirm Product Lead / Data Analyst controls and the header data-through badge remain absent. Keep the Hide usernames feature where present and the cutoff in methodology.
- Check shared asset callers so web theming does not inadvertently change README/GitHub figures or the standalone V2 page.

These are acceptance requirements for later app implementation. Updating the skill alone does not make them passing runtime checks.

### v2 dashboard

Check affected combinations of scoped/full archive, dark/light theme, metric drawer, chart controls, summary-table modes, profile filters and selection. Verify that the Product Lead / Data Analyst controls and header data-through badge are absent, including after reload and redraw. Check that old stored role preferences no longer change the unified view, useful content from the former perspectives remains accessible, Hide usernames still works, and the cutoff remains clear in methodology. Full-archive mode must not display scoped-only analyses as if they covered all years.

Exercise state transitions that can be broken by re-rendering: selected threshold, selected user, sorting, tooltip dismissal and focus. Verify appropriate error handling when the JSON is unavailable. A working local fetch does not validate the original database results.

### GitHub and documentation

Identify actual embedded image paths before editing variants. Check SVG parsing, viewBox/background coverage, title alignment, annotation clipping and legibility at intended Markdown widths. Inspect GitHub rendering when access is available; if only a local render is checked, state that limitation.

Check links from README to docs and assets. Do not describe updated `.svg` files as updated `.png` files unless those files were actually regenerated and verified.

## Accessibility and Responsive Conditions

Use the global skill's accessibility guidance when available. At minimum, verify the changed task by keyboard, visible focus, readable contrast, suitable names and non-pointer access to essential chart values. Check narrow and wide layouts, widths around affected breakpoints and enlarged text.

Avoid whole-page horizontal overflow; intentional table scrolling should be local and usable. Sticky headers must not cover focused content. A chart's container fitting the viewport does not establish that its labels are readable. Both supported themes in the adapted V1 need review after a shared colour change; check V2 too if shared files are changed.

Existing `role`, `aria-*` and reduced-motion rules are useful foundations; they do not prove a complete access implementation. Do not claim full accessibility conformance from source inspection or an automated scan alone.

## Known Review Areas from the Inspected Baseline

These are source-review findings, not a request to repair the application during skill creation:

- v2 uses “return-rate” language for completed-gap incidence; inspect its meaning when editing those labels.
- Distribution renderers intentionally show partial ranges; preserve disclosure and investigate omitted ranges before describing a full distribution.
- Some analytical payload values and profile samples are embedded in the generator. Regenerating JSON is not fresh BigQuery validation.
- Name hiding affects display; original identities remain in source data, and search/export behaviour needs explicit review for any stronger privacy claim.
- Canvas/SVG charts, sortable headers, click-selectable rows and tab helpers need actual keyboard/accessibility checks when touched; current code is not certification.

Resolve relevant issues within the current request; report unrelated material concerns without silently expanding the work into a full redesign.

## Tests and Reporting

Use existing relevant project checks if present. For a presentation-only edit, targeted runtime and visual verification may be sufficient. Add automated tests for durable behavioural risk rather than static wording or one-off spacing. Test calculation invariants only if calculations or their mappings change.

A useful handoff states what changed, target version, relevant verification and material remaining gaps. Do not imply a commit, push, database update or live deployment unless it actually occurred within the authorised work.

## Package Usage

This folder contains `SKILL.md` and eight focused references. Keep the directory intact. Relative links inside references resolve within `references/`; paths naming application files are relative to the ListenBrainz repository, not the skill directory.

In an Antigravity host that discovers skill folders, make the complete `listenbrainz-ux-design/` folder available through that host's supported skill location. Prefer project-local scope for this project's instructions. Installation or overwriting an existing installed skill is separate from preparing this package.

In ChatGPT, make `SKILL.md` and relevant references available as files and explicitly request their use. If archive inspection is available, the ZIP can supply the folder; otherwise extract the Markdown files. Attachment does not by itself establish automatic global installation. The same instructions can be applied with whichever file and browser tools the host provides.

Use `global-ux-design` alongside this package where available. No sibling path is hard-coded because host installation layouts differ. If the global skill is unavailable, use the essential rules here and explain any missing supporting guidance rather than pretending to have read it.

## Package Acceptance

- All relative Markdown links resolve.
- Frontmatter identifies `listenbrainz-ux-design` and its project-specific scope.
- Referenced repository paths exist in the inspected baseline or are explicitly conditional.
- No copied raw profiles, credentials, machine-specific author paths or unfinished scaffolds are included.
- The archive contains exactly the intended skill root and readable Markdown files.

Related: [Project Context](01-project-context.md), [Analytical Contract](02-analytical-contract.md), [Chart Specifications](05-chart-specifications.md).
