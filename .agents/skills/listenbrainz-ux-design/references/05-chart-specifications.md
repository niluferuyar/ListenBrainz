# 05 — Chart Specifications

## Shared Analytical Rules

Use [Analytical Contract](02-analytical-contract.md) for grain, populations and formulas. Presentation work preserves chart type, values, percentile method, scales, category identity and analytical annotations. The approved theme adaptation may change foreground, background, grid and series shades for legibility, while preserving category meaning and relationships; it must not recalculate or simplify the analysis. A discovered semantic defect should be disclosed and corrected within authorised scope, not perpetuated as a style requirement.

Counts, percentages and cumulative values need explicit units and denominators. Bar magnitudes use a zero baseline. Keep logarithmic transforms, independent scales and any truncated display unmistakable. Do not use green or red to imply good or bad engagement from an inactivity duration alone.

## Chart Inventory

| Chart/family | Assets or source | Interpretation to retain |
|---|---|---|
| Annual records | `assets/figures/yearly_record_counts*` | Archive coverage and scoped years; records are not distinct users |
| Annual distinct users | `assets/figures/yearly_distinct_users*` | Distinct within each year; do not sum across years |
| Habitual gaps | `assets/figures/habitual_listening_frequency*` | Distribution of per-user median positive completed gaps |
| Extended-gap incidence | `assets/figures/long_hiatus_user_incidence*` | Share of eligible users with at least one qualifying completed gap |
| Maximum gaps | `assets/figures/user_max_inactivity_gaps*` | Distribution of each eligible user's longest completed gap |
| Combined Step 2 × Step 3 | `assets/figures/combined_step2_step3_modal.svg` + interactive cohort bars & proportional circles in `index.html` | Cross-tabulation of longest completed break vs. final inactivity at 31 Dec 2017 (`N = 1,972` eligible users; `234 / 368 = 63.6%` of `≥365d` ended `< 90d`) |
| Final inactivity (90d & ECDF) | Interactive SVG renderers in `index.html` & `dashboard.html` | All `2,039` scoped users, right-censored at `31 December 2017` (`69.6% < 90d`, `90.3% < 180d`, `3.0%` / `62` users `≥ 1,080d`) |

## GitHub Figure Master (`assets/figures/*_modal.svg`)

All GitHub README bar charts (`yearly_record_counts_modal.svg`, `yearly_distinct_users_modal.svg`, `long_hiatus_user_incidence_modal.svg`, and `combined_step2_step3_modal.svg`) share the finalized dark-navy (`#0b1528`, `rx="12"`) visual language: rounded bars (`rx="5"`), vertical semi-transparent gradient fills (`48%` top → `12%` bottom), and crisp `1.2px` outlines (`stroke-opacity="0.85"`). Always validate standalone `.svg` files as strict XML (`xml.etree.ElementTree`) and use literal Unicode characters (`≥`, `–`) rather than HTML entities (`&ge;`).

## Asset Variants and Generation

README figures may use `_modal.svg` variants. A normal `.svg`, a `_modal.svg` and a `.png` are separate files; editing one does not update the others. Search all Markdown and HTML callers to determine the required output set. Do not regenerate unreferenced variants merely to create activity.

The inspected `generate_dashboard_data.py` builds JSON; it is not an SVG generator. Find the real chart-generation source before claiming reproducible regeneration. If a standalone SVG is the maintained source, a careful direct edit may be appropriate. After modifying geometry, verify valid XML, clipping, labels, legends and the rendered result. Editing raster copies is a separate decision, not an automatic consequence of changing an SVG.

The app's approved V2-derived theme treatment is separate from the GitHub figure master. Do not overwrite README chart assets solely to theme V1; inspect shared callers and isolate web-specific variants or rendering where needed. GitHub exports retain their existing presentation unless a separate request changes them.

## V1 Charts in Both Themes

Apply the V2-derived visual system to V1 chart containers and internals, including enlarged/modal views. Theme plot backgrounds, titles, axes, ticks, gridlines, legends, annotations, selection indicators and tooltips. Series colours may use theme-specific shades but must retain consistent identities and analytical meaning.

V1 embeds standalone SVG images with their own backgrounds and colours. Styling the surrounding HTML card does not necessarily theme an externally loaded SVG. Choose an intentional approach: theme-aware inline SVG, equivalent web-only light/dark variants, or rendering from the same verified data and geometry. Preserve labels, scales, percentiles and the current chart type. Do not use a blanket CSS inversion filter as the theme solution.

Inventory embedded and modal asset paths separately. Both the thumbnail and enlarged version must match the active theme. A modal opened after a theme change must not load an old dark-only image into a light surface. If a shared GitHub asset is reused, keep the README appearance intact through explicit variant ownership.

Changing theme must retain the selected threshold and slider position, hover/focus dismissal behaviour and exact summary values. Redraw canvas where required, and update responsive SVG styles or assets without losing keyboard focus. Keep essential chart values accessible beyond colour or pointer-only inspection.

## Distribution Integrity

Keep per-user medians, per-user maxima and final intervals distinct in titles, axes and tooltips. State whether a display is a histogram, ECDF or summary. An ECDF's cumulative percentage and histogram bin percentage are different quantities.

The data generator comments describe median-gap histogram counts as floored user medians. A label like “2d” therefore needs its actual bin interpretation checked; do not present it as proof that every user's median equals exactly two days. The binned display need not reproduce continuous reported percentiles precisely.

The inspected v2 distribution renderer shows only the first 14 median bins plus a >30-day overflow category, and only the first 12 final-inactivity bins. Treat these as partial views. Do not relabel them as complete distributions or set a partial cumulative endpoint to 100%. When a task addresses completeness, show omitted ranges, offer navigation or provide an explicit truncation explanation using the full underlying data. Never invent the missing bins.

## Extended-Gap Exploration

The selected threshold and hover inspection are independent. Hovering a different bar must not change selection. Activating a bar updates selection and its persistent summary; pointer exit dismisses the transient tooltip. If a slider exists in the target surface, keep it synchronised. Do not add a slider to v2 simply because the narrative app has one.

Tooltip content should include threshold, share and count, for example “≥150 days · 34.03% (671 users)”. Keep the cohort visible nearby. Offer equivalent keyboard/touch inspection; “hover-only” is a pointer behaviour description, not permission to exclude other input methods.

The inspected v2 label “Hiatus Return-Rate Thresholds” risks implying conditional return probability. For a copy-correction task, prefer “Users with Completed Gaps by Minimum Duration” or another precise label, and review headings, accessible names, empty states and export labels together. This is an identified wording concern, not evidence that the underlying analysis estimates return probabilities.

## Scope, Captions and Responsive Behaviour

In full-archive mode, scoped completed-gap and profile metrics remain unavailable unless separately measured. Do not reuse scoped percentages under a full-archive heading. Keep source/cutoff context visible through resizing and theme changes.

Use one short analytical takeaway outside the chart image where appropriate. Repeated annotation lists may be removed only when equivalent values remain accessible and no material qualification disappears. Avoid cutting important text to meet a fixed card height.

Validate legends and annotations at actual display widths. Use fewer ticks, wrapped legends or more space before shrinking typography. Ensure canvas and SVG data can be understood without pointer-only tooltips, using existing tables or a suitable equivalent representation.

Related: [Visual System](04-visual-system.md), [Components and Interactions](06-components-and-interactions.md), [Acceptance and Verification](08-acceptance-and-verification.md).
