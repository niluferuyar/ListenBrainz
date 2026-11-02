# ListenBrainz Behavioral Churn & Inactivity Gap Analysis (2006–2017)

Descriptive and percentile analysis of user listening activity in the ListenBrainz dataset (**2006–2017 inclusive**) to establish an evidence-based behavioral churn threshold.

> **Dataset Background & Evolution of Audio Scrobbling**: This dataset captures digital music listening histories that mirror the macro-evolution of modern audio tracking. Aside from `1970` Unix Epoch placeholder entries (caused by missing temporal metadata) and a handful of fragmented early-2000s records, continuous data expands into a robust stream starting in **2005–2006**—the exact era when **Audioscrobbler** merged into **Last.fm** to popularise automated web-scrobbling. These legacy listening histories have since been preserved and archived on **ListenBrainz**, an open-source platform launched by the **MetaBrainz Foundation** in **2015** that natively supports the original Audioscrobbler protocol to safeguard user data ownership.

---

## Repository Structure

```text
ListenBrainz/
├── README.md                                        # Project overview & executive summary
├── docs/
│   ├── 01_data_scope_and_record_counts.md           # Step 1: Dataset scope, yearly record & user counts (2006–2017)
│   └── 02_inactivity_gap_analysis.md                # Step 2: Completed inactivity gap stats, percentiles & distributions
├── sql/
│   ├── 01_yearly_record_counts.sql                  # BigQuery SQL: Yearly record & distinct user counts (2006–2017)
│   ├── 02_inactivity_gap_summary_stats.sql          # BigQuery SQL: Inactivity gap summary & exact percentiles (>= 1d)
│   └── 03_users_inactive_90plus_days.sql            # BigQuery SQL: DDL for users_inactive_90plus_days table
├── data/
│   ├── yearly_record_counts_full_1970_2018.csv      # Full dataset yearly record & user counts (1970–2018, 18 rows)
│   ├── yearly_record_counts_2006_2017.csv           # Scoped yearly record & distinct user counts (2006–2017, 12 rows)
│   ├── inactivity_gap_distribution_1_to_180d.csv    # Daily user & gap counts for inactive_days 1..180
│   └── users_inactive_90plus_days.csv               # All 853 users who returned after >= 90 inactive days
└── assets/
    ├── figures/                                     # Crisp SVG vector charts & 300-DPI PNG exports
    │   ├── yearly_record_counts.{svg,png}
    │   ├── yearly_distinct_users.{svg,png}
    │   ├── inactivity_gap_distribution_linear.{svg,png}
    │   ├── inactivity_gap_distribution_log.{svg,png}
    │   └── inactivity_gap_distribution_tail.{svg,png}
    └── interactive/
        └── inactivity_gaps_chart.html               # Interactive HTML chart (Linear / Log / Tail views + tooltips)
```

---

## Executive Summary of Findings

### Step 1: Dataset Scope & Justification for the `2006–2017` Window
- **Full Unfiltered Dataset (`1970–2018`)**: The `listenbrainz1.listenbrainz.listen_analysis` table contains **146,914,257 total records** across **2,684 distinct users**, spanning from `1970-01-01 00:00:00 UTC` to `2018-07-24 16:57:19 UTC`.
- **Why `1970–2005` and `2018` Are Excluded**:
  1. **Unix Epoch Placeholders (`1970`)**: There are **369,886 records** timestamped at `1970-01-01 00:00:00 UTC` (time zero of Unix time, stored when a system converts a missing, invalid, or uninitialised `0` timestamp into a datetime). After `1970`, the data jumps directly to `1991`.
  2. **Sparse Pre-2005 Outliers (`1991`, `2000`, `2004`)**: Only **8 records** exist in `1991`, **2 records** in `2000`, and **1 record** in `2004`.
  3. **Historical Platform Inflection & Early Ramp-Up (`2005–2006`)**: Continuous data begins mid-February `2005` (`2,479,347` records, `290` users, starting `2005-02-13`) and expands into a robust full-year stream in **`2006`** (`4,426,017` records, `441` users)—the exact era when **Audioscrobbler** merged into **Last.fm** to popularise automated web-scrobbling (later preserved and archived via **ListenBrainz**, launched by MetaBrainz in 2015). Starting in `2006` therefore aligns the analysis window with the first complete calendar year of mainstream automated scrobbling, even though early adoption years (`2005–2008`) naturally have lower volume than later peak years.
  4. **Truncated Final Year (`2018`)**: `2018` has significantly fewer records (**5,369,140** across `1,987` users) because the dataset ends mid-year on `2018-07-24 16:57:19 UTC`.
- **Resulting Scoped Table (`listenbrainz1.listenbrainz.listen_analysis_filtered`, `2006–2017` Inclusive)**: Filtering the raw table to `2006-01-01 <= listened_at < 2018-01-01` and materialising `listenbrainz1.listenbrainz.listen_analysis_filtered` captures **138,695,873 records (94.41% of the entire table)** and **2,039 distinct users**, with annual listening volume growing every year from **4.43M** (2006) to **16.81M** (2017) and annual active users rising from **441** (2006) to **1,893** (2017). All downstream analyses in Step 2 query `listen_analysis_filtered` directly.
- Full details & Unix Epoch breakdown: [`docs/01_data_scope_and_record_counts.md`](docs/01_data_scope_and_record_counts.md)

![ListenBrainz Yearly Listening Volume Across Full Dataset (1970–2018)](assets/figures/yearly_record_counts.svg)

![ListenBrainz Yearly Distinct User Count Across Full Dataset (1970–2018)](assets/figures/yearly_distinct_users.svg)

---

### Step 2: Completed Inactivity Gap Statistics (`inactive_days >= 1`)
Multiple listens on the same UTC calendar day are collapsed into a single active day per user (**2,765,823 total user-active days** across the **2,039** scoped users). Completed inactivity gaps between consecutive active days are measured as:

```sql
inactive_days = DATE_DIFF(next_active_date, active_date, DAY) - 1
```

#### Right-Censoring & Filtered User / Listening Activity Accounting (`2,039 → 1,972` Users)
- **Active-Day Level Filtering**:
  - **Right-Censored Final Active Days (`next_active_date IS NULL`)**: Every user's final observed active day in `2006–2017` (**2,039 active-day rows**, representing **169,473 listening records** or `0.12%` of scoped listens) has no subsequent return date in the window and is excluded as an open-ended right-censored observation.
  - **Zero-Day Consecutive Transitions (`inactive_days = 0`)**: Back-to-back active days (**2,322,640 transitions**, or **84.04%** of non-censored transitions, representing **127,172,759 listening records**) reflect continuous daily listening rather than an inactivity break and are excluded.
- **User-Level Filtering (`67` Users Filtered Out | `660,638` Listening Records)**:
  - **25 Users (Single Active Day Only — Purely Right-Censored)**: Active on only 1 calendar day in `2006–2017` (`next_active_date IS NULL`, 0 transitions), accounting for **309 listening records** (`25` active days; avg `12.36` listens/user).
  - **42 Users (Unbroken Consecutive Streak Then Right-Censored)**: Listened strictly on consecutive back-to-back days (`inactive_days = 0`) before their final right-censored day without ever completing a `>= 1` day break, accounting for **660,329 listening records** (`3,819` active days; avg `15,722.12` listens/user).
  - **1,972 Included Users (`96.71%` of Scoped Users | `99.52%` of Scoped Listens)**: The remaining **1,972 users** (representing **138,035,235 total listening records** across **2,761,979 active days**) experienced at least one completed inactivity break (`inactive_days >= 1`), generating **441,144 strictly positive completed inactivity gaps**:

| Metric | Value |
| :--- | ---: |
| **Total Completed Gap Count (`inactive_days >= 1`)** | **441,144** |
| **Distinct Users Contributing** | **1,972** |
| **Mean (`inactive_days`)** | **4.71** days |
| **Standard Deviation (`inactive_days`)** | **35.17** days |
| **Median (P50)** | **2** days |
| **P75 Percentile** | **3** days |
| **P90 Percentile** | **6** days |
| **P95 Percentile** | **11** days |
| **P99 Percentile** | **43** days |
| **Gaps > 30 Days** | **1.46%** *(6,439 gaps)* |
| **Gaps > 60 Days** | **0.70%** *(3,106 gaps)* |
| **Gaps > 90 Days** | **0.47%** *(2,092 gaps)* |
| **Gaps > 180 Days** | **0.23%** *(1,029 gaps)* |

![Completed Inactivity Gap Distribution — Linear Scale](assets/figures/inactivity_gap_distribution_linear.svg)

- Full step-by-step analysis, Log10 and 30–180d tail charts, and user-level return breakdowns: [`docs/02_inactivity_gap_analysis.md`](docs/02_inactivity_gap_analysis.md)
- Interactive chart widget: [`assets/interactive/inactivity_gaps_chart.html`](assets/interactive/inactivity_gaps_chart.html)
