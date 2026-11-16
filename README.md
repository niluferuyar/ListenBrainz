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
│   ├── 02_inactivity_gap_analysis.md                # Step 2: Habitual listening frequency & long hiatus incidence across users
│   └── 03_final_inactivity_and_disengagement_analysis.md # Step 3: Final incomplete inactivity & pre-disengagement behaviour
├── sql/
│   ├── 01_yearly_record_counts.sql                  # BigQuery SQL: Yearly record & distinct user counts (2006–2017)
│   ├── 02_inactivity_gap_summary_stats.sql          # BigQuery SQL: Per-user median percentiles & long hiatus incidence
│   ├── 03_users_inactive_90plus_days.sql            # BigQuery SQL: DDL for users_inactive_90plus_days table
│   └── 04_step3_final_inactivity_analysis.sql       # BigQuery SQL: Step 3 user-level & summary disengagement tables
├── data/
│   ├── yearly_record_counts_full_1970_2018.csv      # Full dataset yearly record & user counts (1970–2018, 18 rows)
│   ├── yearly_record_counts_2006_2017.csv           # Scoped yearly record & distinct user counts (2006–2017, 12 rows)
│   ├── inactivity_gap_distribution_1_to_180d.csv    # Daily user & gap counts for inactive_days 1..180
│   ├── users_inactive_90plus_days.csv               # All 853 users who returned after >= 90 inactive days
│   ├── step3_final_inactivity_summary_stats.csv     # Step 3 summary stats for final & previous 3 completed gaps
│   ├── step3_frequency_comparison_by_band.csv       # Step 3 frequency & gap comparisons by final inactivity band
│   └── step3_frequency_comparison_by_baseline_tier.csv # Step 3 frequency & final gap comparisons by baseline regularity tier
└── assets/
    ├── figures/                                     # Crisp SVG vector charts & 300-DPI PNG exports
    │   ├── yearly_record_counts.{svg,png}
    │   ├── yearly_distinct_users.{svg,png}
    │   ├── habitual_listening_frequency.{svg,png}   # Step 2 Chart 1: User-Level Median Inactivity Gaps (Days) (1d–30d, 0%–100%)
    │   ├── long_hiatus_user_incidence.{svg,png}     # Step 2 Chart 2: Bar chart of users experiencing extended hiatuses (>=30d..>=395d)
    │   ├── user_max_inactivity_gaps.{svg,png}       # Step 2 Chart 3: User-Level Maximum Completed Inactivity Gaps (Days) (1d–3,507d, 0%–100%)
    │   ├── step3_final_inactivity_distribution.{svg,png} # Step 3 Chart 1: ECDF & band distribution of final incomplete gaps (N=2,039)
    │   ├── step3_final_vs_previous_gaps.{svg,png}   # Step 3 Chart 2: Final incomplete gap vs. previous 3 completed gaps
    │   ├── step3_historical_vs_recent_frequency.{svg,png} # Step 3 Chart 3: 365d baseline vs. Month −3, Month −2, Month −1 (N=1,700)
    │   └── step3_frequency_by_inactivity_band.{svg,png} # Step 3 Chart 4: Pre-disengagement frequency by final inactivity band
    └── interactive/
        └── inactivity_gaps_chart.html               # Interactive HTML chart (Habitual Listening Frequency + Long Hiatus views)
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
- **Definition of a Completed Inactivity Gap**: An inactivity break of one or more full UTC calendar days (`inactive_days >= 1`) bounded on **both sides** by observed listening activity (`active_date` followed by a subsequent `next_active_date`), meaning the user paused listening and later **returned** to the platform.
- Multiple listens on the same UTC calendar day are collapsed into a single active day per user. Completed inactivity gaps between consecutive active days are measured as:

```sql
inactive_days = DATE_DIFF(next_active_date, active_date, DAY) - 1
```

Because back-to-back active days (`inactive_days = 0`, **84.04%** of transitions) represent continuous daily listening rather than inactivity, summary statistics are computed over **strictly positive completed inactivity gaps (`inactive_days >= 1`)**.

> **Why Per-User Statistics Are Calculated First (`N = 1,972` Users)**
> Frequent daily listeners generate hundreds of short 1–2 day breaks, whereas occasional listeners may have only a few multi-year gaps. To prevent heavy listeners from dominating the results, inactivity statistics are **first calculated for each user individually and then summarized across the user population** (with each user contributing one observation):
> 1. Collapse each user's listening history into unique active UTC calendar days.
> 2. Calculate all completed inactivity gaps (`inactive_days >= 1`) between consecutive active days for each user.
> 3. Compute user-level summary metrics—including each user's typical (median) gap and longest (`user_max`) gap.
> 4. Summarize those user-level metrics across the **1,972** eligible users. *(Out of the 2,039 scoped users, 25 were active on only a single day and 42 listened strictly on consecutive days with `inactive_days = 0`, leaving 1,972 users with at least one completed inactivity gap of 1 day or longer.)*

#### 2.1 Habitual Listening Frequency — Per-User Median Percentiles (`N = 1,972` Users)
The percentiles below describe the distribution of **user-level median inactivity gaps** across the `1,972` users, each user contributing one observation:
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

![User-Level Median Inactivity Gaps (Days)](assets/figures/habitual_listening_frequency.svg)

---

#### 2.2 Extended Inactivity Gap Incidence Across Users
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

![Users Experiencing Extended Inactivity Hiatuses Before Returning](assets/figures/long_hiatus_user_incidence.svg)

---

#### 2.3 User-Level Maximum Completed Inactivity Gaps (`user_max`, `N = 1,972` Users)
Examining the distribution of each user's single longest completed inactivity gap (`user_max`) across all `1,972` users highlights the multi-year tail of returning listeners:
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

![User-Level Maximum Completed Inactivity Gaps (Days)](assets/figures/user_max_inactivity_gaps.svg)

- Full step-by-step analysis: [`docs/02_inactivity_gap_analysis.md`](docs/02_inactivity_gap_analysis.md)
- Interactive chart widget: [`assets/interactive/inactivity_gaps_chart.html`](assets/interactive/inactivity_gaps_chart.html)

---

### Step 3: Final Inactivity & Pre-Disengagement Behaviour Analysis (`N = 2,039` Scoped Users)
Step 2 showed that users frequently return after multi-month or multi-year breaks (`43.26%` after `>= 90` days, `18.66%` after `>= 365` days). Step 3 extends the investigation to **every user's right-censored final inactivity period** as of the **`2017-12-31`** observation cutoff (`final_inactive_days = DATE_DIFF(DATE '2017-12-31', last_active_date, DAY)`) and examines whether users' listening frequency decays during the **final 90 calendar days** (`Month −3`, `Month −2`, `Month −1`) prior to `last_active_date` relative to their non-overlapping **365-day historical baseline** (`454` to `90` days prior).

> **Eligible Populations & Persistent BigQuery Tables**: All `2,039` scoped users are retained in `listenbrainz1.listenbrainz.step3_user_disengagement_analysis` (`1,972` with `>= 1` completed gap, `1,947` with `>= 2` gaps, `1,913` with `>= 3` gaps, `25` single-day users, and `42` unbroken consecutive-day users). Unobserved pre-onboarding history is strictly masked as `NULL` (never treated as zero activity), yielding `N = 1,890` users with a complete 90-day recent window (`observed_span_days >= 89`) and `N = 1,700` users with a complete non-overlapping 365-day historical baseline (`observed_span_days >= 454`).

#### 3.1 Final Incomplete Inactivity Distribution (`N = 2,039` Users)
- **Active Near the Cutoff**: Nearly one-third of all users (**32.81%**, `669` users) listened on `2017-12-31` (`final_inactive_days = 0`), half (**50.27%**, `1,025` users) were active within `8` days (`P50 = 8 days`), and **59.83%** (`1,220` users) fall within the `0–29 days` band.
- **Upper Tail & Q3 2017 Snapshot Cluster**: Only **7.16%** (`146` users) have a final absence of `365+` days (`P95 = 660 days`, `P99 = 2,285.5 days`, `Max = 3,657 days`). Notably, **20.70%** (`422` users) have a final gap in the `90–179 days` band (last active July–September 2017) compared with just **2.55%** (`52` users) across the entire six-month `180–364 days` band (January–June 2017).

| Exploratory Final Inactivity Band (as of 31 Dec 2017) | Share of Scoped Users (%) | Number of Users (`N = 2,039`) | Median Final Gap in Band |
| :--- | ---: | ---: | ---: |
| **`0–29 days`** *(active in Dec 2017)* | **59.83%** | **1,220** | **0 days** |
| **`30–89 days`** *(last active Oct–Nov 2017)* | **9.76%** | **199** | **65 days** |
| **`90–179 days`** *(last active Jul–Sep 2017)* | **20.70%** | **422** | **141 days** |
| **`180–364 days`** *(last active Jan–Jun 2017)* | **2.55%** | **52** | **256 days** |
| **`365+ days`** *(last active in 2006–2016)* | **7.16%** | **146** | **929 days** |

![Step 3: Distribution of Final Incomplete Inactivity Gaps](assets/figures/step3_final_inactivity_distribution.svg)

---

#### 3.2 Final Gap vs. Last Three Completed Inactivity Gaps
- **Upper-Tail Widening on `previous_gap_1`**: Across `previous_gap_3` (`N = 1,913`) and `previous_gap_2` (`N = 1,947`), the median completed gap is **1 day** (`P90 = 9d` and `11d`, `P95 = 26.4d` and `28.4d`). On the most recent completed gap (`previous_gap_1`, `N = 1,972`), the median nudges to **2 days**, while `P90` rises to **16 days**, `P95` nearly doubles to **53.9 days**, and the mean increases from **9.5d** to **23.5d**.
- **72.82% of Users Have Already Returned From a Completed Break as Long as Their Final Gap**: While `final_inactive_days` exceeds `previous_gap_1` for **53.14%** (`1,048 / 1,972`) and exceeds the user's median completed gap for **58.06%** (`1,145 / 1,972`), it exceeds the user's **longest completed gap (`user_max_completed_gap`)** for only **27.18%** (`536 / 1,972`). Strictly monotonic gap widening (`previous_gap_3 < previous_gap_2 < previous_gap_1`) occurs in only **8.15%** (`156 / 1,913`) of users.

| Gap Measurement | Eligible Users (`N`) | Median (`P50`) | `P75` | `P90` | `P95` | `P99` | Max | Mean (SD) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Third-Most-Recent Completed Gap (`previous_gap_3`)** | **1,913** | **1 day** | **3 days** | **9 days** | **26.4 days** | **256.7 days** | **1,534 days** | **11.9d** *(72.2d)* |
| **Second-Most-Recent Completed Gap (`previous_gap_2`)** | **1,947** | **1 day** | **3 days** | **11 days** | **28.4 days** | **158.1 days** | **1,076 days** | **9.5d** *(50.6d)* |
| **Most Recent Completed Gap (`previous_gap_1`)** | **1,972** | **2 days** | **4 days** | **16 days** | **53.9 days** | **463.6 days** | **3,394 days** | **23.5d** *(159.9d)* |
| **Final Incomplete Inactivity Gap (`final_inactive_days`)** | **2,039** | **8 days** | **123 days** | **171 days** | **660 days** | **2,285.5 days** | **3,657 days** | **130.5d** *(381.8d)* |

![Step 3: Final Incomplete Gap vs. Last Three Completed Inactivity Gaps](assets/figures/step3_final_vs_previous_gaps.svg)

---

#### 3.3 Pre-Disengagement Listening Frequency & Historical Baseline Comparison (`N = 1,890` & `N = 1,700`)
- **No Population-Wide Pre-Disengagement Tapering**: Across `N = 1,890` users with full 90-day recent history, median active days per 30-day window holds steady at **21 days** in `Month −3`, **21 days** in `Month −2`, and **21 days** in `Month −1` (means: `18.08d -> 18.23d -> 18.90d`). Only **11.85%** (`224` users) exhibit a strict monotonic decline (`Month −3 > Month −2 > Month −1`).
- **Comparison Against 365-Day Baseline (`N = 1,700`)**: The 365-day baseline averages **17.50 active days/30d** (median **19.15d**), compared with a 3-month recent average of **18.31 active days/30d** (median **20.67d**). Only **13.65%** (`232 / 1,700`) drop by `>= 5` active days in `Month −1` below their baseline, and only **1.88%** (`32 / 1,700`) decline monotonically from baseline through all three final months.
- **Structural Dichotomy Across Final Inactivity Bands**:
  - **Long-Absence Users (`180–364d` and `365+d`) Were Chronically Low-Frequency, Long-Hiatus Listeners**: Rather than decaying from 20+ active days/month down to zero in their final 90 days, users in the `180–364d` (`52` users) and `365+d` (`146` users) bands had low historical baselines all along (**7.60d** and **7.67d** mean active days/30d; medians **4.03d** and **4.60d**), and **77.08%** (`180–364d`) and **73.24%** (`365+d`) had **previously completed and returned from a `>= 90` day hiatus** (**50.00%** and **34.51%** from a `>= 365` day hiatus!).
  - **`90–179d` Users (`422` Users) Mirror Active Daily Listeners**: Users who stopped in July–September 2017 (`90–179d`) maintained **25 median active days/month** across `Month −3`, `Month −2`, and `Month −1` (baseline median **22.19d**), pointing to an abrupt Q3 2017 archive/export snapshot cutoff rather than gradual disengagement.

| Final Inactivity Band | Total Users (`N`, `%`) | Median `user_max` Gap | Prior `>= 90d` Gap (%) | Prior `>= 365d` Gap (%) | Final > `user_max` (%) | Baseline per 30d (Mean / Med) | Month −3 (Mean / Med) | Month −2 (Mean / Med) | Month −1 (Mean / Med) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **`0–29 days`** | **1,220** *(59.83%)* | **50 days** | **39.80%** | **16.07%** | **3.08%** | **18.68d** / 20.22d | **19.52d** / 22d | **19.67d** / 22d | **20.06d** / 22d |
| **`30–89 days`** | **199** *(9.76%)* | **70 days** | **44.75%** | **22.65%** | **44.75%** | **15.94d** / 17.34d | **14.68d** / 15d | **15.38d** / 17d | **16.52d** / 18d |
| **`90–179 days`** | **422** *(20.70%)* | **46 days** | **38.25%** | **15.25%** | **69.00%** | **19.24d** / 22.19d | **20.22d** / 25d | **20.15d** / 24.5d | **21.46d** / 25d |
| **`180–364 days`** | **52** *(2.55%)* | **330.5 days** | **77.08%** | **50.00%** | **43.75%** | **7.60d** / 4.03d | **8.89d** / 4d | **7.98d** / 5d | **9.09d** / 8d |
| **`365+ days`** | **146** *(7.16%)* | **231.5 days** | **73.24%** | **34.51%** | **85.21%** | **7.67d** / 4.60d | **6.91d** / 1d | **7.35d** / 2d | **7.98d** / 3d |

![Step 3: Historical Baseline vs. Final Three Months Listening Frequency](assets/figures/step3_historical_vs_recent_frequency.svg)

![Step 3: Pre-Disengagement Listening Frequency by Final Inactivity Band](assets/figures/step3_frequency_by_inactivity_band.svg)

- Full Step 3 report, validation checks, spot-checks, and analytical synthesis: [`docs/03_final_inactivity_and_disengagement_analysis.md`](docs/03_final_inactivity_and_disengagement_analysis.md)
- Reproducible Step 3 BigQuery SQL script: [`sql/04_step3_final_inactivity_analysis.sql`](sql/04_step3_final_inactivity_analysis.sql)
