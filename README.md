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
Multiple listens on the same UTC calendar day are collapsed into a single active day per user. Completed inactivity gaps between consecutive active days are measured as:

```sql
inactive_days = DATE_DIFF(next_active_date, active_date, DAY) - 1
```

Because back-to-back active days (`inactive_days = 0`, **84.04%** of transitions) represent continuous daily listening rather than inactivity, summary statistics are computed over **strictly positive completed inactivity gaps (`inactive_days >= 1`)**.

#### Side-by-Side Comparison: Pooled Event-Level vs. Per-User Aggregated Statistics
Pooling all `441,144` gaps together weights heavy daily listeners (who generate hundreds of short 1–2 day breaks) far more heavily than occasional listeners. Computing summary statistics **for each user first (`N = 1,972` users)** and then aggregating across users (giving every user equal weight) reveals substantially longer typical and tail inactivity breaks:

| Metric (`inactive_days >= 1`) | Pooled Event-Level *(All 441,144 Gaps Pooled)* | Per-User Level: **Mean Across Users** *(Equal Weight per User, N = 1,972)* | Per-User Level: **Median Across Users** *(Typical User, N = 1,972)* |
| :--- | ---: | ---: | ---: |
| **Sample Size / Gaps per User** | **441,144** total gaps | **223.70** gaps / user | **182.00** gaps / user |
| **Mean (`inactive_days`)** | **4.71** days | **11.76** days | **3.29** days |
| **Standard Deviation (`inactive_days`)** | **35.17** days | **30.61** days | **6.53** days |
| **Median (`P50`)** | **2.00** days | **3.85** days | **1.00** day |
| **`P75` Percentile** | **3.00** days | **8.58** days | **3.00** days |
| **`P90` Percentile** | **6.00** days | **20.29** days | **5.00** days |
| **`P95` Percentile** | **11.00** days | **34.00** days | **8.67** days |
| **`P99` Percentile** | **43.00** days | **94.40** days | **22.38** days |
| **Max Completed Gap (`max`)** | **3,979** days *(global max)* | **234.52** days *(mean user max)* | **60.00** days *(median user max)* |
| **Gaps > 30 Days** | **1.46%** *(6,439 gaps)* | **3.01%** *(mean user % > 30d)* | **64.35%** of users had `>= 1` gap `> 30d` |
| **Gaps > 60 Days** | **0.70%** *(3,106 gaps)* | **1.79%** *(mean user % > 60d)* | **49.95%** of users had `>= 1` gap `> 60d` |
| **Gaps > 90 Days** | **0.47%** *(2,092 gaps)* | **1.42%** *(mean user % > 90d)* | **43.00%** of users had `>= 1` gap `> 90d` |
| **Gaps > 180 Days** | **0.23%** *(1,029 gaps)* | **0.91%** *(mean user % > 180d)* | **30.88%** of users had `>= 1` gap `> 180d` |

![Completed Inactivity Gap Distribution — Linear Scale](assets/figures/inactivity_gap_distribution_linear.svg)

- Full step-by-step analysis, Log10 and 30–180d tail charts, and user-level return breakdowns: [`docs/02_inactivity_gap_analysis.md`](docs/02_inactivity_gap_analysis.md)
- Interactive chart widget: [`assets/interactive/inactivity_gaps_chart.html`](assets/interactive/inactivity_gaps_chart.html)
