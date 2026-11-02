# Step 2: Completed Inactivity Gap Analysis & Behavioral Churn Thresholding

## 1. Methodology & Definitions
To establish an evidence-based behavioral churn threshold, we query the scoped table `listenbrainz1.listenbrainz.listen_analysis_filtered` (**2006–2017 inclusive**, `138,695,873` records across `2,039` users) and analyze completed inactivity gaps between consecutive active listening days for each user:

1. **Daily Aggregation**: Collapse multiple listens on the same UTC calendar day into a single active day per user (`active_date = DATE(listened_at)`).
2. **Chronological Ordering & Gap Calculation**: Order each user's active days chronologically and compute the number of inactive calendar days between consecutive active days:
   ```sql
   inactive_days = DATE_DIFF(next_active_date, active_date, DAY) - 1
   ```
3. **Completed Gaps Only (`next_active_date IS NOT NULL`)**: Exclude right-censored trailing periods after a user's final observed active day.
4. **Exclusion of Zero-Day Transitions (`inactive_days >= 1`)**:
   - Back-to-back active listening days yield `inactive_days = 0` (**2,322,640** transitions, or **84.04%** of all consecutive active-day pairs).
   - Because listening on consecutive calendar days represents continuous daily engagement rather than an inactivity break—and heavily zero-inflates percentile statistics—all descriptive statistics below are computed strictly over **true inactivity breaks (`inactive_days >= 1`)**.

### 1.1 Right-Censoring & Filtered User / Listening Activity Accounting (`2,039 → 1,972` Users)
In survival and behavioral churn analysis, a user's **final observed active day** in the `2006–2017` window has no subsequent return date (`next_active_date IS NULL`). Because we only know the user remained inactive *at least* until the end of the observation window—not when (or if) a future return occurred—that trailing open-ended period is **right-censored** and must be excluded from completed gap distributions.

#### A. Active-Day & Listening Record Breakdown (`2,765,823` Total Active Days | `138,695,873` Listens)
| Active-Day Transition Category | Active-Day Rows | Distinct Users | Listening Records on Those Days | % of Scoped Listens | Status in Step 2 |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **Right-Censored Final Active Day (`next_active_date IS NULL`)** | **2,039** | **2,039** | **169,473** | **0.12%** | **Excluded** *(open-ended trailing period)* |
| **Zero-Day Consecutive Transition (`inactive_days = 0`)** | **2,322,640** | **2,004** | **127,172,759** | **91.69%** | **Excluded** *(continuous daily streak, not a break)* |
| **Completed Inactivity Gap (`inactive_days >= 1`)** | **441,144** | **1,972** | **11,353,641** | **8.19%** | **Included** *(strictly positive completed breaks)* |
| **Total Scoped Dataset (`2006–2017`)** | **2,765,823** | **2,039** | **138,695,873** | **100.00%** | — |

#### B. User-Level Filtering: Why `67` Users (`2,039 → 1,972`) Were Filtered Out
Filtering out right-censored final days (`next_active_date IS NULL`) and zero-day consecutive transitions (`inactive_days = 0`) removes **67 distinct users** (**3.29%** of the `2,039` scoped users), accounting for **660,638 total listening records** (**0.48%** of scoped listening activity) across **3,844 active days**:

| User Cohort (`2006–2017`) | Distinct Users | Total Listening Records | % of Scoped Listens | Total Active Days | Mean Listens / User | Mean Active Days / User | Explanation |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | :--- |
| **1. Filtered: Single Active Day Only (Purely Right-Censored)** | **25** | **309** | **<0.01%** | **25** | 12.36 | 1.00 | Active on only 1 calendar day (`next_active_date IS NULL`); 0 completed transitions |
| **2. Filtered: Unbroken Daily Streak Then Right-Censored** | **42** | **660,329** | **0.48%** | **3,819** | 15,722.12 | 90.93 | Active only on consecutive back-to-back days (`inactive_days = 0`) before permanent right-censoring; 0 breaks of `>= 1` day |
| **Subtotal — All Filtered Users (`1 + 2`)** | **67** | **660,638** | **0.48%** | **3,844** | **9,860.27** | **57.37** | **Zero completed inactivity gaps (`inactive_days >= 1`)** |
| **3. Included Users (`>= 1` Completed Gap of `>= 1` Day)** | **1,972** | **138,035,235** | **99.52%** | **2,761,979** | **69,997.58** | **1,400.60** | **Contribute all 441,144 completed inactivity gaps (`inactive_days >= 1`)** |
| **Total Scoped Users (`2006–2017`)** | **2,039** | **138,695,873** | **100.00%** | **2,765,823** | **68,021.52** | **1,356.46** | **Full `2006–2017` user base** |

---

## 2. Summary & Percentile Statistics (`inactive_days >= 1`)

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
| **Percentage of Completed Gaps > 30 Days** | **1.46%** *(6,439 gaps)* |
| **Percentage of Completed Gaps > 60 Days** | **0.70%** *(3,106 gaps)* |
| **Percentage of Completed Gaps > 90 Days** | **0.47%** *(2,092 gaps)* |
| **Percentage of Completed Gaps > 180 Days** | **0.23%** *(1,029 gaps)* |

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
