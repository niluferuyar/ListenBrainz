<h1><img src="assets/interactive/listenbrainz_logo.png" alt="ListenBrainz" height="48" align="absmiddle" />&nbsp;&nbsp;ListenBrainz | Exploring Behavioural Churn Through Listening Data</h1>

**Project Overview**

This project investigates whether historical ListenBrainz listening records (2006–2017) can support a reliable measure of behavioural churn. It examines completed breaks, subsequent returns to recorded listening activity, and final inactivity before evaluating whether recorded listening activity is a valid proxy for platform engagement.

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
        ├── index.html                               # Full interactive narrative case study
        ├── dashboard.html                           # Standalone executive overview dashboard
        └── dashboard_data.json                      # Verified BigQuery aggregates & 50 curated profiles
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

![User-Level Median Inactivity Gaps (Days)](assets/figures/habitual_listening_frequency_modal.svg)

> Most users have short intervals between recorded listens  
> (**median** 1 day; **P90** 5 days).

---

#### 2.2 Extended Inactivity Gap Incidence Across Users
Although 99% of users have a typical (median) inactivity gap of 22.4 days or less, extended breaks followed by a return to recorded listening activity are common. The table below shows the proportion and number of eligible users (out of `N = 1,972`) who experienced at least one completed inactivity gap at or above each duration threshold:

- **30 to 150 days (1–5 months):** Nearly two-thirds of eligible users (**65.01%**, 1,282 users) had a completed break of at least 30 days. More than half (**50.25%**, 991 users) had one of at least 60 days, **43.26%** (853 users) at least 90 days, **38.08%** (751 users) at least 120 days, and **34.03%** (671 users) at least 150 days.
- **180 to 330 days (6–11 months):** Almost one-third (**30.98%**, 611 users) had a completed break of at least 180 days, declining gradually to **21.86%** (431 users) at 300 days and **20.33%** (401 users) at 330 days.
- **365 to 395 days (1 year+):** **18.66% of eligible users (368 of 1,972)** had at least one completed inactivity gap of 365 days or longer before returning to recorded listening activity, and **17.24%** (340 users) had one of at least 395 days.

Because long breaks can be followed by another recorded listen, gap duration alone does not establish permanent departure.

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

![Extended Inactivity Gap Incidence Across Users (2006–2017)](assets/figures/long_hiatus_user_incidence_modal.svg)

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

![User-Level Maximum Completed Inactivity Gaps (Days)](assets/figures/user_max_inactivity_gaps_modal.svg)

> User-level maximum completed gaps span from days to nearly a decade (P50 60d; P90 664.6d; max 3,507d). Because completed gaps only observe users who eventually returned, they cannot separate temporary breaks from permanent disengagement.  
> *Cohort: N = 1,972 users | P50: 60d · P75: 242d · P90: 664.6d · P95: 1,103.2d · P99: 2,120.5d · Max: 3,507d*

- Full step-by-step analysis: [`docs/02_inactivity_gap_analysis.md`](docs/02_inactivity_gap_analysis.md)
- Interactive case study & executive dashboard: [`assets/interactive/index.html`](assets/interactive/index.html) · [`assets/interactive/dashboard.html`](assets/interactive/dashboard.html)

### Basis for Step 3 — Moving from Completed Gaps to Final Inactivity

By definition, completed gaps end with a return to recorded listening activity and therefore exclude each user's final inactivity interval where no return is observed within the study window.

To examine those open intervals across all **2,039 scoped users**, **Step 3 measures each user's final inactivity period** from their last recorded listening date to the observation cutoff of **31 December 2017**, alongside each user's three most recent completed inactivity gaps and active listening days across three consecutive 30-day windows (`P1`–`P3`) ending on their last recorded listening date.

---

### Step 3: Final Inactivity & Prior Listening Patterns

Across all **2,039 scoped users**, final inactivity periods (`DATE_DIFF('2017-12-31', MAX(active_date), DAY)`) end at the fixed observation cutoff of **31 December 2017**, so subsequent behaviour is unobserved.

- **Most final gaps are short:** **69.6%** (`1,419` users) have a final inactivity period under 90 days—including **32.8%** (`669` users) active on the cutoff date (`0` days)—and **90.3%** fall under 180 days (**median: 8 days**; **P75: 123 days**; **P90: 171 days**).
- **Long right-censored tail:** The remaining **9.7%** extend up to **3,657 days**, with **62 users (3.0%)** having no recorded listening activity for **1,080 days or longer**.

The table below shows the 10 users with the longest final inactivity periods (the interactive case study and dashboard explore 50 curated profiles spanning long-tenure contrast, multi-year breaks, extreme daily record counts, and recent activity; these profiles are illustrative examples rather than a statistically representative sample of all 2,039 scoped users).

#### Sample Data — 10 Longest Final Inactivity Periods

*Top 10 users ranked by final inactivity duration (descending).*

| User | Dtach | kcolebro | marionette | psi29a | lastfmisgarbage | white.thief | achmad | Hezair | knodalyte | slaypnir |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| First&nbsp;Active&nbsp;Date | 2006‑01‑01 | 2008‑02‑07 | 2008‑02‑07 | 2006‑01‑06 | 2008‑11‑06 | 2008‑07‑31 | 2008‑02‑22 | 2009‑12‑21 | 2010‑01‑12 | 2006‑01‑11 |
| Last&nbsp;Active&nbsp;Date | 2007‑12‑27 | 2008‑06‑09 | 2008‑06‑09 | 2008‑06‑16 | 2009‑01‑04 | 2009‑02‑04 | 2009‑12‑19 | 2010‑02‑04 | 2010‑03‑14 | 2010‑04‑03 |
| Total&nbsp;Active&nbsp;Days | 183 | 122 | 122 | 411 | 4 | 38 | 122 | 13 | 4 | 50 |
| Total&nbsp;Listening&nbsp;Events | 6,370 | 9,650 | 9,650 | 26,348 | 135 | 824 | 1,526 | 160 | 26 | 1,876 |
| **Final&nbsp;Inactivity&nbsp;(days)** | **3,657** | **3,492** | **3,492** | **3,485** | **3,283** | **3,252** | **2,934** | **2,887** | **2,849** | **2,829** |
| Previous&nbsp;Gap&nbsp;1&nbsp;(days) | 463 | 1 | 1 | 6 | 56 | 16 | 153 | 8 | 58 | 1,478 |
| Previous&nbsp;Gap&nbsp;2&nbsp;(days) | 1 | 1 | 1 | 23 | NULL | 77 | 85 | 1 | NULL | 1 |
| Previous&nbsp;Gap&nbsp;3&nbsp;(days) | 1 | NULL | NULL | 17 | NULL | 11 | 50 | 1 | NULL | 1 |
| Active&nbsp;Days&nbsp;—&nbsp;Month&nbsp;1 | 1 | 29 | 29 | 5 | 1 | 2 | 1 | 10 | 2 | 3 |
| Active&nbsp;Days&nbsp;—&nbsp;Month&nbsp;2 | 0 | 29 | 29 | 6 | 3 | 0 | 0 | NULL | 0 | 0 |
| Active&nbsp;Days&nbsp;—&nbsp;Month&nbsp;3 | 0 | 30 | 30 | 15 | NULL | 0 | 0 | NULL | NULL | 0 |

#### Combined Evidence from Steps 2 and 3 — Long Listening Breaks Do Not Establish Churn

Cross-tabulating each eligible user's **longest completed break (Step 2)** against their **final inactivity at 31 December 2017 (Step 3)** across all **1,972 eligible users** shows that even users with year-long or multi-year prior breaks predominantly ended the observation window with recent recorded activity:

| Longest Completed Break (Step 2) | Eligible Users (`N = 1,972`) | Active on Cutoff (`0d`) | `1–89d` | `90–179d` | `180+d` | Ended Window `< 90d` |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| `1–29d` | 690 (35.0%) | 282 (40.9%) | 218 (31.6%) | 165 (23.9%) | 25 (3.6%) | **72.5%** (500) |
| `30–89d` | 429 (21.8%) | 151 (35.2%) | 172 (40.1%) | 82 (19.1%) | 24 (5.6%) | **75.3%** (323) |
| `90–179d` | 242 (12.3%) | 67 (27.7%) | 96 (39.7%) | 54 (22.3%) | 25 (10.3%) | **67.4%** (163) |
| `180–364d` | 243 (12.3%) | 65 (26.7%) | 97 (39.9%) | 38 (15.6%) | 43 (17.7%) | **66.7%** (162) |
| **`≥ 365d`** | **368 (18.7%)** | **91 (24.7%)** | **143 (38.9%)** | **61 (16.6%)** | **73 (19.8%)** | **63.6% (234)** |

Of the **368 users** who experienced a completed break of 365 days or longer, **234 (63.6%)** ended the observation window with fewer than 90 days of final inactivity. Recorded inactivity cannot reliably distinguish platform disengagement from interrupted tracking or retrospective submissions, and final inactivity intervals are right-censored at 31 December 2017.

- Step 3 table documentation: [`docs/03_final_inactivity_and_disengagement_analysis.md`](docs/03_final_inactivity_and_disengagement_analysis.md)
- Reproducible Step 3 BigQuery SQL script: [`sql/04_step3_final_inactivity_analysis.sql`](sql/04_step3_final_inactivity_analysis.sql)

---

### Conclusion & Analytical Decision

#### Analytical Decision — Discontinue Unsupported Churn Analysis

> **Therefore, the decision was made to discontinue the churn investigation rather than impose a churn threshold unsupported by the data.**

Recorded inactivity was initially treated as a potential proxy for user churn. However, further investigation showed that the available listening records could not reliably distinguish platform disengagement from inconsistent tracking or retrospective uploads. The proposed measure therefore lacked sufficient validity for estimating churn.

#### Why the Four Business Questions Remain Unanswered

The initial objective of this study was to answer four key business questions:
- What was the monthly churn rate between 2006 and 2017?
- Why do users take breaks from the platform, and do they eventually return?
- What could be done to keep users engaged with the platform?
- How could user disengagement and churn be prevented?

Answering these questions requires reliable evidence of platform engagement and permanent departure, which historical listening records in this dataset cannot establish.

#### Key Takeaway

Ultimately, this study demonstrates how findings from the exploratory phase of data analysis can guide the direction of an investigation and inform when to stop rather than force an unsupported metric.

#### Proposed Future Evidence

A separate future churn investigation would require submission-time provenance—metadata separating live listening tracking from bulk or retrospective history uploads (not present in this archive).
