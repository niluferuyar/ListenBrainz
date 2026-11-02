# Step 2: Completed Inactivity Gap Analysis & Behavioral Churn Thresholding

## 1. Methodology & Definitions
To establish an evidence-based behavioral churn threshold, we query the scoped table `listenbrainz1.listenbrainz.listen_analysis_filtered` (**2006–2017 inclusive**, `138,695,873` records across `2,039` users) and analyze completed inactivity gaps between consecutive active listening days for each user:

1. **Daily Aggregation**: Collapse multiple listens on the same UTC calendar day into a single active day per user (`active_date = DATE(listened_at)`).
2. **Chronological Ordering & Gap Calculation**: Order each user's active days chronologically and compute the number of inactive calendar days between consecutive active days:
   ```sql
   inactive_days = DATE_DIFF(next_active_date, active_date, DAY) - 1
   ```
3. **Completed Gaps Only (`next_active_date IS NOT NULL`)**: Include only transitions between two observed active days.
4. **Exclusion of Zero-Day Transitions (`inactive_days >= 1`)**:
   - Back-to-back active listening days yield `inactive_days = 0` (**2,322,640** transitions, or **84.04%** of all consecutive active-day pairs).
   - Because listening on consecutive calendar days represents continuous daily engagement rather than an inactivity break—and heavily zero-inflates percentile statistics—all descriptive statistics below are computed strictly over **true inactivity breaks (`inactive_days >= 1`)**.

---

## 2. Per-User Aggregated Summary & Percentile Statistics (`inactive_days >= 1`)

> **Why Per-User Statistics Are Calculated First**: In order to avoid heavy listeners biasing the statistics (since frequent daily listeners generate hundreds of short 1–2 day breaks), summary statistics (`mean`, `stddev`, `P50`, `P75`, `P90`, `P95`, `P99`, `max`, and threshold rates) are **first calculated for each user individually (`N = 1,972` users) and then aggregated across all users**.
>
> **Why `N = 1,972` Users Out of `2,039` Scoped Users?** To have a completed inactivity gap (`inactive_days >= 1`), a user must be active on a day, pause for at least 1 full calendar day, and return on a later active day. Out of the `2,039` users in `listen_analysis_filtered`, **67 users** had zero `>= 1` day completed gaps (**25 users** were active on only 1 single day in the dataset, and **42 users** listened every single consecutive day with `inactive_days = 0` without ever taking a `>= 1` day break before stopping). The remaining **1,972 users** experienced at least one `>= 1` day inactivity gap (`441,144` total gaps).

| Metric (`inactive_days >= 1`, `N = 1,972` Users) | Mean Across Users *(Equal Weight per User)* | Median Across Users *(Typical User)* |
| :--- | ---: | ---: |
| **Completed Gaps per User (`inactive_days >= 1`)** | **223.70** gaps / user *(441,144 total)* | **182.00** gaps / user |
| **Mean (`inactive_days`)** | **11.76** days | **3.29** days |
| **Standard Deviation (`inactive_days`)** | **30.61** days | **6.53** days |
| **Median (`P50`)** | **3.85** days | **1.00** day |
| **`P75` Percentile** | **8.58** days | **3.00** days |
| **`P90` Percentile** | **20.29** days | **5.00** days |
| **`P95` Percentile** | **34.00** days | **8.67** days |
| **`P99` Percentile** | **94.40** days | **22.38** days |
| **Max Completed Gap (`max`)** | **234.52** days | **60.00** days |
| **Gaps > 30 Days** | **3.01%** *(mean user % > 30d)* | **64.35%** of users had `>= 1` gap `> 30d` |
| **Gaps > 60 Days** | **1.79%** *(mean user % > 60d)* | **49.95%** of users had `>= 1` gap `> 60d` |
| **Gaps > 90 Days** | **1.42%** *(mean user % > 90d)* | **43.00%** of users had `>= 1` gap `> 90d` |
| **Gaps > 180 Days** | **0.91%** *(mean user % > 180d)* | **30.88%** of users had `>= 1` gap `> 180d` |

---

## 3. Distribution Visualizations (1 to 180 Days)

### 3.1 Linear Scale (1–180 Days, Distinct User Count)
![Completed Inactivity Gap Distribution — Linear Scale](../assets/figures/inactivity_gap_distribution_linear.svg)

### 3.2 Log10 Scale (1–180 Days, Distinct User Count)
![Completed Inactivity Gap Distribution — Log10 Scale](../assets/figures/inactivity_gap_distribution_log.svg)

### 3.3 Zoomed Tail View (30–180 Days, Distinct User Count)
![Completed Inactivity Gap Distribution — 30 to 180 Day Tail](../assets/figures/inactivity_gap_distribution_tail.svg)

> **Interactive Widget**: Open [`assets/interactive/inactivity_gaps_chart.html`](../assets/interactive/inactivity_gaps_chart.html) in any browser to toggle scales dynamically and inspect day-by-day hover tooltips.

---

## 4. User-Level Return Behavior Across Candidate Churn Windows
While long breaks represent a small percentage of total gap events (**1.46%** exceed 30 days), over a 12-year observation window many users take at least one extended break and return:

| Inactivity Window (`inactive_days`) | Distinct Users Returning | % of Active User Base (N = 1,972) | Completed Gaps |
| :--- | ---: | ---: | ---: |
| **`30 <= inactive_days < 60`** *(returned between 30 and 59 days)* | **1,047** | **53.09%** | **3,522** |
| **`inactive_days > 60`** *(returned after > 60 days)* | **985** | **49.95%** | **3,106** |
| **`60 < inactive_days <= 90`** *(returned between 61 and 90 days)* | **572** | **29.01%** | **1,014** |
| **`inactive_days >= 90`** *(returned after >= 90 days)* | **853** | **43.26%** | **2,120** |
| **`inactive_days >= 180`** *(returned after >= 180 days)* | **611** | **30.98%** | **1,034** |
| **`inactive_days >= 365`** *(returned after >= 1 year)* | **368** | **18.66%** | **469** |

- **BigQuery Table of >= 90-Day Returning Users**: Saved as `listenbrainz1.listenbrainz.users_inactive_90plus_days` (853 rows) and exported to [`data/users_inactive_90plus_days.csv`](../data/users_inactive_90plus_days.csv).

---

## 5. Reproducible SQL Queries
- Summary & Percentile Statistics: [`sql/02_inactivity_gap_summary_stats.sql`](../sql/02_inactivity_gap_summary_stats.sql)
- Returning Users (>= 90 Days) Table DDL: [`sql/03_users_inactive_90plus_days.sql`](../sql/03_users_inactive_90plus_days.sql)
