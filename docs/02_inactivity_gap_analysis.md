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

> **Why Per-User Statistics Are Calculated First**
> Frequent daily listeners generate hundreds of short 1–2 day breaks, whereas occasional listeners may have only a few multi-year gaps. Pooling all inactivity gaps together would allow heavy listeners to dominate the distribution. To give every user equal weight, summary statistics (such as median and maximum gap lengths) are **first calculated for each user individually (`N = 1,972` users) and then summarized across the user population**.
>
> **Why `N = 1,972` Out of `2,039` Scoped Users?**
> Recording a completed inactivity gap (`inactive_days >= 1`) requires a user to listen on one day, pause for at least one full calendar day, and return on a later day. Out of the **2,039** users in the 2006–2017 dataset, **67 users** had no completed gaps of 1 day or longer:
> - **25 users** were active on only a single calendar day.
> - **42 users** listened on consecutive days (`inactive_days = 0`) without ever taking a 1+ day break before their final recorded activity.
>
> The remaining **1,972 users** experienced at least one completed inactivity gap of 1 day or longer and form the analysis cohort below.

To capture both routine listening habits and long-term return behavior across the 2006–2017 window, the analysis is organized into three complementary views:
1. **Habitual Listening Frequency (Section 2.1):** The distribution of each user's typical (median) inactivity gap.
2. **Extended Inactivity Gap Incidence (Section 2.2):** The share of users who experience at least one break meeting or exceeding candidate thresholds (30 to 395 days) before returning.
3. **User-Level Maximum Inactivity Gaps (Section 2.3):** The distribution of each user's single longest completed break (`user_max`).

---

### 2.1 Habitual Listening Frequency — Per-User Median Percentiles (`N = 1,972` Users)
The percentiles below describe the distribution of **user-level median inactivity gaps** across the `1,972` users (with each user contributing one observation), rather than the pooled distribution of all individual inactivity gaps or the percentage of listening sessions followed by a return within a given number of days:
- **P50:** 50% of users have a typical median inactivity gap of 1 day or less.
- **P75:** 75% of users have a typical median inactivity gap of 3 days or less.
- **P90:** 90% of users have a typical median inactivity gap of 5 days or less.
- **P95:** 95% of users have a typical median inactivity gap of 8.7 days or less.
- **P99:** 99% of users have a typical median inactivity gap of 22.4 days or less. This indicates a relatively long-tailed distribution, with approximately the highest 1% of users having larger typical inactivity gaps.

| **Habitual Listening Frequency (N = 1,972 Users)** | **Median Inactivity Gap Across Users** |
|---|---:|
| Median (P50) | 1 day |
| P75 | 3 days |
| P90 | 5 days |
| P95 | 8.7 days |
| P99 | 22.4 days |

![User-Level Median Inactivity Gaps (Days)](../assets/figures/habitual_listening_frequency.svg)

> Most users have short intervals between recorded listens (median 1 day; P90 5 days). However, typical cadence during active periods does not establish when a user has permanently churned.  
> *Cohort: N = 1,972 users with >= 1 completed gap (2006–2017) | P50: 1d · P75: 3d · P90: 5d · P95: 8.7d · P99: 22.4d*

---

### 2.2 Extended Inactivity Gap Incidence Across Users
Although 99% of users have a typical (median) inactivity gap of 22.4 days or less, most users still take at least one much longer break at some point during the 2006–2017 observation window and later return to the platform. The table below shows the proportion and number of users (out of `N = 1,972`) who experienced at least one completed inactivity gap at or above each duration threshold:

- **30 to 150 days (1–5 months):** Nearly two-thirds of users (**65.01%**, 1,282 users) return after an inactivity gap of at least 30 days. More than half (**50.25%**, 991 users) return after at least 60 days, **43.26%** (853 users) after 90 days, **38.08%** (751 users) after 120 days, and **34.03%** (671 users) after 150 days.
- **180 to 330 days (6–11 months):** Almost one-third of users (**30.98%**, 611 users) return after a six-month break (180+ days). Beyond six months, the share of returning users declines gradually by roughly 1.5 to 3 percentage points for each additional 30 days, reaching **21.86%** (431 users) at 300 days and **20.33%** (401 users) at 330 days.
- **365 to 395 days (1 year+):** Even after a full year or more without listening, **18.66%** of users (368 users) return after at least 365 days of inactivity, and **17.24%** (340 users) return after at least 395 days.

| Minimum Completed Inactivity Gap (Days) | Users Experiencing at Least One Qualifying Gap (%) | Number of Users |
| :--- | ---: | ---: |
| **`>= 30`** | **65.01%** | **1,282** |
| **`>= 60`** | **50.25%** | **991** |
| **`>= 90`** | **43.26%** | **853** |
| **`>= 120`** | **38.08%** | **751** |
| **`>= 150`** | **34.03%** | **671** |
| **`>= 180`** | **30.98%** | **611** |
| **`>= 210`** | **28.30%** | **558** |
| **`>= 240`** | **25.30%** | **499** |
| **`>= 270`** | **23.38%** | **461** |
| **`>= 300`** | **21.86%** | **431** |
| **`>= 330`** | **20.33%** | **401** |
| **`>= 365`** | **18.66%** | **368** |
| **`>= 395`** | **17.24%** | **340** |

![Extended Inactivity Gap Incidence Across Users (2006–2017)](../assets/figures/long_hiatus_user_incidence.svg)

> Extended periods of recorded inactivity followed by renewed activity are common. However, historical completed gaps alone do not establish a reliable behavioural churn threshold.  
> *Cohort: N = 1,972 eligible users | >= 30d: 65.01% (1,282) · >= 90d: 43.26% (853) · >= 365d: 18.66% (368)*

---

### 2.3 User-Level Maximum Completed Inactivity Gaps (`user_max`, `N = 1,972` Users)
Examining the distribution of each user's single longest completed break (`user_max`) across the `1,972` users shows the full range of multi-month and multi-year returns:
- **P50 (Median):** 50% of users have a maximum completed gap of **60 days** or less.
- **P75:** 75% of users have a maximum completed gap of **242 days** or less.
- **P90:** 90% of users have a maximum completed gap of **664.6 days** or less.
- **P95:** 95% of users have a maximum completed gap of **1,103.2 days** or less.
- **P99:** 99% of users have a maximum completed gap of **2,120.5 days** or less, up to a global maximum of **3,507 days**.

| **User-Level Maximum Inactivity Gap (`user_max`, N = 1,972 Users)** | **Maximum Inactivity Gap Across Users** |
|---|---:|
| Median (P50) | 60 days |
| P75 | 242 days |
| P90 | 664.6 days |
| P95 | 1,103.2 days |
| P99 | 2,120.5 days |
| Max Completed Gap Among All Users (`global_max`) | 3,507 days |

![User-Level Maximum Completed Inactivity Gaps (Days)](../assets/figures/user_max_inactivity_gaps.svg)

> User-level maximum completed gaps span from days to nearly a decade (P50 60d; P90 664.6d; max 3,507d). Because completed gaps only observe users who eventually returned, they cannot separate temporary breaks from permanent disengagement.  
> *Cohort: N = 1,972 users | P50: 60d · P75: 242d · P90: 664.6d · P95: 1,103.2d · P99: 2,120.5d · Max: 3,507d*

> **Interactive Widget**: Open [`assets/interactive/inactivity_gaps_chart.html`](../assets/interactive/inactivity_gaps_chart.html) in any browser to switch interactively between the **Habitual Listening Frequency** chart and the **Extended Inactivity Gap Incidence** bar chart.

---

## 3. Reproducible SQL Queries
- Per-User Median Percentiles & Extended Inactivity Gap Incidence: [`sql/02_inactivity_gap_summary_stats.sql`](../sql/02_inactivity_gap_summary_stats.sql)
- Returning Users (>= 90 Days) Table DDL: [`sql/03_users_inactive_90plus_days.sql`](../sql/03_users_inactive_90plus_days.sql)

---

### Step 2 Conclusion — Basis for Further Investigation

The exploratory analysis of completed inactivity gaps revealed that, although users typically experience short breaks between listening activities, extended periods of inactivity followed by a return are relatively common. For example, **18.66% of the analysed users experienced at least one completed inactivity gap of 365 days or longer before resuming listening activity**.

These findings suggest that users' completed inactivity gaps alone do not provide sufficient evidence to establish a reliable behavioural churn threshold. Furthermore, the analysis considers only inactivity periods followed by an observed return, excluding users' final, incomplete inactivity periods.

Therefore, in **Step 3, users' final incomplete inactivity periods**, measured from their last recorded listening date to the dataset's observation cutoff, will be investigated.

These final inactivity periods will be compared with users' three most recent completed inactivity gaps and their listening frequencies during their three most recent active months.

The aim is to investigate whether identifiable changes in listening behaviour precede prolonged inactivity and, more importantly, whether these patterns can provide additional evidence for defining a behavioural churn threshold.
