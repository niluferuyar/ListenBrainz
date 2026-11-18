<h1><img src="assets/interactive/listenbrainz_logo.png" alt="ListenBrainz" height="48" align="absmiddle" />&nbsp;&nbsp;ListenBrainz | Exploring Behavioural Churn Through Listening Data</h1>

**Project Overview**

This project investigates behavioural churn among ListenBrainz users through an exploratory analysis of historical listening records from 2006 to 2017. The objective is to understand users' listening activity, inactivity and return patterns, and assess whether these behaviours can provide meaningful insights into platform engagement and retention.

**The analysis aims to address four key business questions:**

- What was the monthly churn rate between 2006 and 2017?
- Why do users take breaks from the platform, and do they eventually return?
- What could be done to keep users engaged with the platform?
- How could user disengagement and churn be prevented?

**Initial assumption:** Recorded listening activity is treated as a proxy for user engagement with ListenBrainz, while periods without recorded activity are considered potential indicators of disengagement.

> **Dataset Background & Evolution of Audio Scrobbling**: This dataset captures digital music listening histories that mirror the macro-evolution of modern audio tracking. Aside from `1970` Unix Epoch placeholder entries (caused by missing temporal metadata) and a handful of fragmented early-2000s records, continuous data expands into a robust stream starting in **2005–2006**—the exact era when **Audioscrobbler** merged into **Last.fm** to popularise automated web-scrobbling. These legacy listening histories have since been preserved and archived on **ListenBrainz**, an open-source platform launched by the **MetaBrainz Foundation** in **2015** that natively supports the original Audioscrobbler protocol to safeguard user data ownership.

---

## Repository Structure

```text
ListenBrainz/
├── README.md
├── docs/
│   ├── 01_data_scope_and_record_counts.md
│   ├── 02_inactivity_gap_analysis.md
│   └── 03_final_inactivity_and_disengagement_analysis.md
├── sql/
│   ├── 01_yearly_record_counts.sql
│   ├── 02_inactivity_gap_summary_stats.sql
│   ├── 03_users_inactive_90plus_days.sql
│   └── 04_step3_final_inactivity_analysis.sql
├── data/
│   ├── yearly_record_counts_full_1970_2018.csv
│   ├── yearly_record_counts_2006_2017.csv
│   ├── inactivity_gap_distribution_1_to_180d.csv
│   └── users_inactive_90plus_days.csv
└── assets/
    ├── figures/
    │   ├── yearly_record_counts.{svg,png}
    │   ├── yearly_distinct_users.{svg,png}
    │   ├── habitual_listening_frequency.{svg,png}
    │   ├── long_hiatus_user_incidence.{svg,png}
    │   └── user_max_inactivity_gaps.{svg,png}
    └── interactive/
        └── inactivity_gaps_chart.html               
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

![Yearly Listening Volume (1970–2018)](assets/figures/yearly_record_counts_modal.svg)

> Demonstrates steady growth in archived scrobbles across the 2006–2017 analysis window.  
> *Total dataset: 146,914,257 records (1970-01-01 to 2018-07-24) | Scoped window (2006–2017): 138,695,873 records (94.41%)*

![Annual Distinct Users (1970–2018)](assets/figures/yearly_distinct_users_modal.svg)

> Annual distinct user counts increased steadily throughout the 2006–2017 analysis window.  
> *Total dataset: 2,684 distinct users (1970–2018) | Scoped window (2006–2017): 2,039 distinct users*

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

> Most users have short intervals between recorded listens (median 1 day; P90 5 days). However, typical cadence during active periods does not establish when a user has permanently churned.  
> *Cohort: N = 1,972 users with >= 1 completed gap (2006–2017) | P50: 1d · P75: 3d · P90: 5d · P95: 8.7d · P99: 22.4d*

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

![Extended Inactivity Gap Incidence Across Users (2006–2017)](assets/figures/long_hiatus_user_incidence.svg)

> Extended periods of recorded inactivity followed by renewed activity are common. However, historical completed gaps alone do not establish a reliable behavioural churn threshold.  
> *Cohort: N = 1,972 eligible users | >= 30d: 65.01% (1,282) · >= 90d: 43.26% (853) · >= 365d: 18.66% (368)*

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

> User-level maximum completed gaps span from days to nearly a decade (P50 60d; P90 664.6d; max 3,507d). Because completed gaps only observe users who eventually returned, they cannot separate temporary breaks from permanent disengagement.  
> *Cohort: N = 1,972 users | P50: 60d · P75: 242d · P90: 664.6d · P95: 1,103.2d · P99: 2,120.5d · Max: 3,507d*

- Full step-by-step analysis: [`docs/02_inactivity_gap_analysis.md`](docs/02_inactivity_gap_analysis.md)
- Interactive chart widget: [`assets/interactive/inactivity_gaps_chart.html`](assets/interactive/inactivity_gaps_chart.html)

### Step 2 Conclusion — Basis for Further Investigation

The exploratory analysis of completed inactivity gaps revealed that, although users typically experience short breaks between listening activities, extended periods of inactivity followed by a return are relatively common. For example, **18.66% of the analysed users experienced at least one completed inactivity gap of 365 days or longer before resuming listening activity**.

These findings suggest that users' completed inactivity gaps alone do not provide sufficient evidence to establish a reliable behavioural churn threshold. Furthermore, the analysis considers only inactivity periods followed by an observed return, excluding users' final, incomplete inactivity periods.

Therefore, in **Step 3, users' final incomplete inactivity periods**, measured from their last recorded listening date to the dataset's observation cutoff, will be investigated.

These final inactivity periods will be compared with users' three most recent completed inactivity gaps and their listening frequencies during their three most recent active months.

The aim is to investigate whether identifiable changes in listening behaviour precede prolonged inactivity and, more importantly, whether these patterns can provide additional evidence for defining a behavioural churn threshold.

---

### Step 3: Final Inactivity & Pre-Disengagement Behaviour Analysis

This step explores the final incomplete inactivity periods of all 2,039 users, measured from their last recorded listening date to the dataset's observation cutoff (31 December 2017, inclusive).

To better understand users' listening behaviour before their final recorded activity, the analysis also examines their three most recent completed inactivity gaps, listening frequency during the final three months (three consecutive 30-day periods), total observed activity lifespan (from first to last recorded listening date), and average listening frequency across that lifespan.

By combining these metrics into individual user-level behavioural profiles, the analysis aims to identify patterns of listening activity, changes in engagement, and potential signs of disengagement. By examining these patterns across all users, the analysis aims to gather further evidence to evaluate potential behavioural churn thresholds.

The table below presents sample data from selected user profiles.

#### Sample Data — 10 Users with the Longest Final Inactivity Periods

| **`user_name`** | `Dtach` | `kcolebro` | `marionette` | `psi29a` | `lastfmisgarbage` | `white.thief` | `achmad` | `Hezair` | `knodalyte` | `slaypnir` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **`first_active_date`** | `2006‑01‑01` | `2008‑02‑07` | `2008‑02‑07` | `2006‑01‑06` | `2008‑11‑06` | `2008‑07‑31` | `2008‑02‑22` | `2009‑12‑21` | `2010‑01‑12` | `2006‑01‑11` |
| **`last_active_date`** | `2007‑12‑27` | `2008‑06‑09` | `2008‑06‑09` | `2008‑06‑16` | `2009‑01‑04` | `2009‑02‑04` | `2009‑12‑19` | `2010‑02‑04` | `2010‑03‑14` | `2010‑04‑03` |
| **`total_active_days`** | `183` | `122` | `122` | `411` | `4` | `38` | `122` | `13` | `4` | `50` |
| **`total_listen_events`** | `6,370` | `9,650` | `9,650` | `26,348` | `135` | `824` | `1,526` | `160` | `26` | `1,876` |
| **`final_inactive_days`** | `3,657` | `3,492` | `3,492` | `3,485` | `3,283` | `3,252` | `2,934` | `2,887` | `2,849` | `2,829` |
| **`previous_gap_1`** | `463` | `1` | `1` | `6` | `56` | `16` | `153` | `8` | `58` | `1,478` |
| **`previous_gap_2`** | `1` | `1` | `1` | `23` | `NULL` | `77` | `85` | `1` | `NULL` | `1` |
| **`previous_gap_3`** | `1` | `NULL` | `NULL` | `17` | `NULL` | `11` | `50` | `1` | `NULL` | `1` |
| **`active_days_per_month_1`** | `1` | `29` | `29` | `5` | `1` | `2` | `1` | `10` | `2` | `3` |
| **`active_days_per_month_2`** | `0` | `29` | `29` | `6` | `3` | `0` | `0` | `NULL` | `0` | `0` |
| **`active_days_per_month_3`** | `0` | `30` | `30` | `15` | `NULL` | `0` | `0` | `NULL` | `NULL` | `0` |

The analysis suggests that the available ListenBrainz data does not provide sufficiently reliable evidence to establish consistent user engagement patterns or define a behavioural churn threshold.

Since ListenBrainz is a voluntary music-tracking platform, users can either track their listening activity continuously or upload their listening history retrospectively. Consequently, prolonged gaps in recorded activity do not necessarily indicate actual inactivity or disengagement from the platform.

As a result, inactivity gaps and listening frequencies cannot be reliably interpreted as definitive measures of user engagement or churn based on the available records alone.

- Step 3 table documentation: [`docs/03_final_inactivity_and_disengagement_analysis.md`](docs/03_final_inactivity_and_disengagement_analysis.md)
- Reproducible Step 3 BigQuery SQL script: [`sql/04_step3_final_inactivity_analysis.sql`](sql/04_step3_final_inactivity_analysis.sql)

---

### Conclusion

The initial objective of this study was to answer four key business questions:
- What was the monthly churn rate between 2006 and 2017?
- Why do users take breaks from the platform, and do they eventually return?
- What could be done to keep users engaged with the platform?
- How could user disengagement and churn be prevented?

However, answering these questions requires reliable evidence of user engagement and disengagement patterns, which the available dataset cannot sufficiently provide.

Therefore, the decision was made to discontinue the churn investigation rather than impose a churn threshold unsupported by the data.

Ultimately, this study demonstrates how findings from the exploratory phase of data analysis can influence the direction of an investigation and inform decisions about whether and how to proceed with further analysis.
