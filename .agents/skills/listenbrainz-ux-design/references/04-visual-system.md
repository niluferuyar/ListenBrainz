# 04 — Visual System

## Shipped Visual System (Finalized 3 December 2026)

Both `index.html` and `assets/interactive/dashboard.html` share a unified Dark & Light design system persisted via `localStorage` key `lb_theme` (defaulting to system preference with no flash on paint):

- **Floating Sticky Header Card:** `max-width: 1310px` (`5px` top gap with `--bg-canvas` mask above), `12px` radius, subtle drop shadow, `55px` logo (`48px` on standalone `dashboard.html`), inline project introduction (`padding-left: 101px` aligned beneath subtitle), top-right GitHub/LinkedIn/theme icons aligned with the right text edge of the tab-bar CTA, and `34px`-tall uniform action buttons.
- **Tearable Paper Perforated KPI Strips:** Main `.kpi-strip` and docked `.compact-kpi-bar` cards use `2px × 4.5px` alpha-masked transparent slots along inner seams (`-webkit-mask-image` / `mask-image`) with `filter: drop-shadow(...)` on the strip container so scrolling content shows through the perforations and shadows follow the actual cutout.
- **Docked Compact KPI Bar (Steps 1–3 only):** `1310px` wide, `10px` below `chrome.getBoundingClientRect().bottom`, white (`#ffffff`) in Light mode / `#111b2e` in Dark mode, cross-fading seamlessly as the main KPI strip scrolls `20px` past the header. Disabled on **Dashboard** (which freezes the full finding banner + 4-KPI strip instead) and **Conclusion** (no KPI strip).
- **Unified Bar-Chart Language:** All interactive bar charts use rounded corners (`rx="5.5"` / `rx="6"`), dominant `~1.8–2px` stroke, and `20–22%` translucent fill (`--hiatus-bar-fill` / `color-mix`).
- **Project Brief Hexagonal Modal:** Flattened top/bottom vertices (`y=70`/`y=930` in `1060×1000` viewBox), `2px` backdrop blur, centered footer metadata, and light orange filled **Explore the Analysis →** CTA.

## Dark and Light Theme Contract

Provide a clearly labelled, keyboard-operable theme toggle in V1. Remember an explicit choice across reloads using a deliberate preference key; if using an existing key, check its shared impact first. When there is no saved choice, use the supported system preference where practical, with a dark fallback. The user must be able to override it.

Apply the theme before the page paints where practical to avoid a bright or dark flash. Storage failure must not stop the app from loading or toggling. Expose the current theme or toggle action accessibly and keep focus visible in both modes.

Both themes must cover canvas, content surfaces, cards, navigation, form controls, table headers and rows, borders, captions, tooltips, popovers, modals, scroll regions and chart internals. Check logos or other assets against both surfaces. Do not implement light mode as a dark page with an inverted filter.

Theme changes are presentation changes: preserve the active tab, year filter, selected threshold, profile filters/selection, scroll context and all values. Keep the fixed analytical cutoff unchanged. Chart-specific adaptation is governed by [Chart Specifications](05-chart-specifications.md).

## Narrative App Baseline

Defined in the inline style block of `assets/interactive/index.html`:

| Token | Observed value/role |
|---|---|
| `--bg` | `#0B1528`, canvas |
| `--panel` | `#14243C`, primary panels |
| `--panel-alt` | `#192D4A` |
| `--surface-inset` | `#0E1B30` |
| `--data-panel` / `--data-card` | `#182B47` / `#1E3455` |
| `--text` / `--text-soft` / `--muted` | `#F4F6F9` / `#E2E9F3` / `#C8D6E8` |
| `--cyan` / `--teal` / `--amber` | `#29B6F6` / `#2DD4BF` / `#F5B942` |

Inter is the body family with system fallbacks. Observed body text is 16px with 1.65 line height; the main title is 28px/700; KPI values are 25px/700 with tabular numerals. The shell max width is 1280px. Major cards commonly use 14px radii; KPI cards use 10px. These are observed roles, not a requirement to round every element to the same radius.

The cyan/teal/amber roles above describe the old V1 baseline. Migrate UI roles to the approved V2-derived theme system while preserving analytical series meaning. Avoid decorative saturation and arbitrary new colours.

## v2 Baseline

Tokens belong in `assets/interactive/v2/shell.css`; page and component arrangements belong in `styles.css`. The inspected dark theme includes:

| Token | Observed value |
|---|---|
| `--bg-canvas` / `--bg-surface` | `#050814` / `#090E1A` |
| `--bg-elevated` / `--bg-inset` | `#0D1526` / `#060912` |
| `--text-primary` / `--text-secondary` / `--text-muted` | `#F8FAFC` / `#CBD5E1` / `#94A3B8` |
| `--accent-a` / `--accent-b` | `#FF6B35` product / `#38BDF8` analyst |
| `--accent-ui` | `#A5B4FC`, neutral UI accent |
| `--radius-sm` / `--radius-md` / `--radius-lg` | 6px / 9px / 12px |
| `--shell-max-width` | 1640px |

v2 supports a separate light theme. The inspected role-dependent accent maps through `--accent-persp`; this is historical implementation detail, not a requirement to retain the role switch. For the requested unified view, use a consistent existing accent treatment that does not depend on selecting a role. Inspect token consumers before removing or remapping role tokens, and preserve categorical and series meanings. Do not scatter new hex values through components.

Typography uses Inter plus IBM Plex Mono for selected numerical roles. The existing scale includes `--fs-xs: 12.5px`, `--fs-sm: 13px`, `--fs-base: 14px`, `--fs-md: 15px`, `--fs-lg: 18px`, `--fs-xl: 24px`, `--fs-hero: 32px`. These are the implementation baseline, not a certification of readability at every rendered size.

## Readability Changes

Earlier discussions proposed body text of 16–17px and supporting text of 13–14px. Use those as candidate targets for an explicit readability task, after inspecting wrapping and density. Do not silently apply them to all v2 tokens when fixing one label. Prefer coherent role changes over isolated size overrides; verify other consumers of shared tokens.

Do not shrink text to fit a chart or navigation row. Allocate space, wrap content or change layout first. Keep body prose in a readable measure even inside a wide analytical shell. Numeric alignment benefits from tabular figures; a whole table does not need monospace styling.

## Layout and Adaptation

Preserve V1's content relationships while adapting spacing, grids and breakpoints as needed for the approved visual treatment. Do not copy V2's 1640px width uncritically into narrative text; use readable prose measures and appropriate analytical widths. Reflow hero panels, chart grids, KPI strips and control groups without hiding required information. Tables may scroll locally; unrelated page text should not acquire horizontal overflow.

Keep component padding and heading positions consistent within the same surface. Internal plot margins may vary by chart. Distinguish outer card radius from bar-corner radius and tooltip radius.

Theme, focus and reduced-motion styles already exist in v2 and should be adapted to V1 as part of the approved visual transfer. Changes to colours or overlays need verification across both themes and states. Actual contrast must be measured in context; the presence of a colour token is not proof of sufficient contrast.

Related: [Chart Specifications](05-chart-specifications.md), [Components and Interactions](06-components-and-interactions.md), [Acceptance and Verification](08-acceptance-and-verification.md).
