# Step 2: Completed Inactivity Gap Analysis & Behavioral Churn Thresholding

## 1. Methodology & Definitions
To establish an evidence-based behavioral churn threshold, we query the scoped table `listenbrainz1.listenbrainz.listen_analysis_filtered` (**2006–2017 inclusive**, `138,695,873` records across `2,039` users) and analyze completed inactivity gaps between consecutive active listening days for each user:

> **Definition of a Completed Inactivity Gap**: A **completed inactivity gap** is a period of one or more full UTC calendar days without any listening activity (`inactive_days >= 1`) that is bounded on **both sides** by observed active listening days (`active_date` followed by a subsequent `next_active_date`). In other words, the user paused listening for `inactive_days` full calendar days and subsequently **returned** to listen again.

1. **Daily Aggregation**: Collapse multiple listens on the same UTC calendar day into a single active day per user (`active_date = DATE(listened_at)`).
2. **Chronological Ordering & Gap Calculation**: Order each user's active days chronologically and compute the number of inactive calendar days between consecutive active days:
   ```sql
   inactive_days = DATE_DIFF(next_active_date, active_date, DAY) - 1
   ```
3. **Completed Gaps Only (`next_active_date IS NOT NULL`)**: Include only transitions between two observed active days (where a return date `next_active_date` exists).
4. **Exclusion of Zero-Day Transitions (`inactive_days >= 1`)**:
   - Back-to-back active listening days yield `inactive_days = 0` (**2,322,640** transitions, or **84.04%** of all consecutive active-day pairs).
   - Because listening on consecutive calendar days represents continuous daily engagement rather than an inactivity break—and heavily zero-inflates percentile statistics—all descriptive statistics below are computed strictly over **true completed inactivity gaps (`inactive_days >= 1`)**.

---

## 2. Per-User Aggregated Inactivity Statistics (`inactive_days >= 1`, `N = 1,972` Users)

> **Why Per-User Statistics Are Calculated First**: In order to avoid heavy listeners and extreme outlier users biasing the statistics (since frequent daily listeners generate hundreds of short 1–2 day breaks, while rare returners can have multi-year gaps), percentiles (`P50`, `P75`, `P90`, `P95`, `P99`) and maximum gap lengths are **first calculated for each user individually (`N = 1,972` users) and then aggregated across all users using the median**.
>
> **Why `N = 1,972` Users Out of `2,039` Scoped Users?** To have a completed inactivity gap (`inactive_days >= 1`), a user must be active on a day, pause for at least 1 full calendar day, and return on a later active day. Out of the `2,039` users in `listen_analysis_filtered`, **67 users** had zero `>= 1` day completed gaps (**25 users** were active on only 1 single day in the dataset, and **42 users** listened every single consecutive day with `inactive_days = 0` without ever taking a `>= 1` day break before stopping). The remaining **1,972 users** experienced at least one `>= 1` day completed inactivity gap.

Because **day-to-day habitual listening frequency** (what fraction of a user's gaps resolve within `X` days) and **multi-year hiatus incidence** (what percentage of users ever experience at least one extended break `> X` days over `2006–2017`) measure two distinct behavioral dimensions, we separate them into two dedicated tables and charts below.

---

### 2.1 Habitual Listening Frequency — Per-User Median Percentiles (`N = 1,972` Users)
Computing each percentile (`P50`, `P75`, `P90`, `P95`, `P99`) within each user's completed gaps first—and taking the **median across all `1,972` users**—cleanly isolates true habitual listening frequency from one-off multi-month outliers, while the non-cumulative daily user count (`1d` to `30d`) shows the immediate drop-off from Day 1 onward:
- **`P50` (`1.00` day)**: **1,935 users** (**98.12%**) experience 1-day completed breaks.
- **`P75` (`3.00` days)**: **1,742 users** (**88.34%**) experience 3-day completed breaks.
- **`P90` (`5.00` days)**: **1,592 users** (**80.73%**) experience 5-day completed breaks.
- **`P95` (`8.67` days)**: **1,178 users** (**59.74%**) experience 9-day completed breaks.
- **`P99` (`22.38` days)**: **352 users** (**17.85%**) experience 22-day completed breaks.

| Habitual Listening Frequency<br>(`inactive_days >= 1`, `N = 1,972` Users) | Median Across Users<br>*(Typical User)* | Distinct User Count<br>*(Non-Cumulative)* |
| :--- | ---: | ---: |
| **Median (`P50`)** | **1.00** day | **1,935** users *(98.12%)* |
| **`P75`** | **3.00** days | **1,742** users *(88.34%)* |
| **`P90`** | **5.00** days | **1,592** users *(80.73%)* |
| **`P95`** | **8.67** days | **1,178** users *(59.74%, Day 9)* |
| **`P99`** | **22.38** days | **352** users *(17.85%, Day 22)* |

![Habitual Listening Frequency Across Users](../assets/figures/habitual_listening_frequency.svg)

---

### 2.2 Long Hiatus & Extended Break Incidence Across Users
While **99%** (`1,952` users) of a typical user's gaps are **22.38 days or shorter**, a typical user's **single longest completed break (`user_max`, the 100th percentile of their personal gap distribution)** has a median of **60.00 days** across the `1,972` users. Consequently, over the 12-year observation window (`2006–2017`), a large proportion of users take at least one extended break (`> 30d`, `> 60d`, `> 90d`, or `> 180d`) and subsequently return:

| Long Hiatus / Extended Break Metric<br>(`inactive_days >= 1`, `N = 1,972` Users) | Value Across Users |
| :--- | ---: |
| **Users with `>= 1` Completed Gap `> 30` Days** | **64.35%** *(1,269 users)* |
| **Users with `>= 1` Completed Gap `> 60` Days** | **49.95%** *(985 users)* |
| **Users with `>= 1` Completed Gap `> 90` Days** | **43.00%** *(848 users)* |
| **Users with `>= 1` Completed Gap `> 180` Days** | **30.88%** *(609 users)* |
| **Median of User Max Completed Gaps (`user_max`)** | **60.00** days |
| **Max Completed Gap Among All Users (`global_max`)** | **3,979** days |

![Users Experiencing Extended Inactivity Hiatuses Before Returning](../assets/figures/long_hiatus_user_incidence.svg)

> **Interactive Widget**: Open [`assets/interactive/inactivity_gaps_chart.html`](../assets/interactive/inactivity_gaps_chart.html) in any browser to switch interactively between the **Habitual Listening Frequency** chart and the **Long Hiatus User Incidence** bar chart.

---

## 3. User-Level Return Behavior Across Candidate Churn Windows
To complement the cumulative hiatus incidence above (`> 30d`, `> 60d`, `> 90d`, `> 180d`), the table below breaks down user return counts and total completed gap occurrences across specific candidate inactivity windows:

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

## 4. Reproducible SQL Queries
- Per-User Median Percentiles & Long Hiatus Incidence: [`sql/02_inactivity_gap_summary_stats.sql`](../sql/02_inactivity_gap_summary_stats.sql)
- Returning Users (>= 90 Days) Table DDL: [`sql/03_users_inactive_90plus_days.sql`](../sql/03_users_inactive_90plus_days.sql)
