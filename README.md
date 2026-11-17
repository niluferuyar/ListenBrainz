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
│   └── 03_final_inactivity_and_disengagement_analysis.md # Step 3: User disengagement & final inactivity table
├── sql/
│   ├── 01_yearly_record_counts.sql                  # BigQuery SQL: Yearly record & distinct user counts (2006–2017)
│   ├── 02_inactivity_gap_summary_stats.sql          # BigQuery SQL: Per-user median percentiles & long hiatus incidence
│   ├── 03_users_inactive_90plus_days.sql            # BigQuery SQL: DDL for users_inactive_90plus_days table
│   └── 04_step3_final_inactivity_analysis.sql       # BigQuery SQL: Step 3 user disengagement table (N = 2,039)
├── data/
│   ├── yearly_record_counts_full_1970_2018.csv      # Full dataset yearly record & user counts (1970–2018, 18 rows)
│   ├── yearly_record_counts_2006_2017.csv           # Scoped yearly record & distinct user counts (2006–2017, 12 rows)
│   ├── inactivity_gap_distribution_1_to_180d.csv    # Daily user & gap counts for inactive_days 1..180
│   └── users_inactive_90plus_days.csv               # All 853 users who returned after >= 90 inactive days
└── assets/
    ├── figures/                                     # Crisp SVG vector charts & 300-DPI PNG exports
    │   ├── yearly_record_counts.{svg,png}
    │   ├── yearly_distinct_users.{svg,png}
    │   ├── habitual_listening_frequency.{svg,png}   # Chart 1: User-Level Median Inactivity Gaps (Days) (1d–30d, 0%–100%)
    │   ├── long_hiatus_user_incidence.{svg,png}     # Chart 2: Bar chart of users experiencing extended hiatuses (>=30d..>=395d)
    │   └── user_max_inactivity_gaps.{svg,png}       # Chart 3: User-Level Maximum Completed Inactivity Gaps (Days) (1d–3,507d, 0%–100%)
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

### Step 2 Conclusion — Basis for Further Investigation

The exploratory analysis of completed inactivity gaps revealed that, although users typically experience short breaks between listening activities, extended periods of inactivity followed by a return are relatively common. For example, **18.66% of the analysed users experienced at least one completed inactivity gap of 365 days or longer before resuming listening activity**.

These findings suggest that users' completed inactivity gaps alone do not provide sufficient evidence to establish a reliable behavioural churn threshold. Furthermore, the analysis considers only inactivity periods followed by an observed return, excluding users' final, incomplete inactivity periods.

Therefore, in **Step 3, users' final incomplete inactivity periods**, measured from their last recorded listening date to the dataset's observation cutoff, will be investigated.

These final inactivity periods will be compared with users' three most recent completed inactivity gaps and their listening frequencies during their three most recent active months.

The aim is to investigate whether identifiable changes in listening behaviour precede prolonged inactivity and, more importantly, whether these patterns can provide additional evidence for defining a behavioural churn threshold.

---

### Step 3: Final Inactivity & Pre-Disengagement Behaviour Analysis (`N = 2,039` Scoped Users)
Persistent BigQuery table: `listenbrainz1.listenbrainz.step3_user_disengagement_analysis` (`2,039` rows, ordered by `final_inactive_days DESC`).

#### Data Schema

| Column | Definition |
| :--- | :--- |
| **`user_name`** | Unique user identifier. |
| **`first_active_date`** | First observed UTC listening day (`DATE(listened_at)`). |
| **`last_active_date`** | Last observed UTC listening day (`DATE(listened_at)`). |
| **`total_active_days`** | Total distinct active UTC listening days across `2006–2017`. |
| **`total_listen_events`** | Total listening records (`listened_at`) across `2006–2017`. |
| **`final_inactive_days`** | Final incomplete inactivity gap in calendar days up to `2017-12-31`: `DATE_DIFF(DATE '2017-12-31', last_active_date, DAY)`. |
| **`previous_gap_1`** | Most recent completed inactivity gap (`inactive_days >= 1`) prior to `last_active_date`. |
| **`previous_gap_2`** | Second-most-recent completed inactivity gap (`inactive_days >= 1`) prior to `last_active_date`. |
| **`previous_gap_3`** | Third-most-recent completed inactivity gap (`inactive_days >= 1`) prior to `last_active_date`. |
| **`active_days_month_1`** | Distinct active listening days in **Month −1** (`29` days before `last_active_date` through `last_active_date`). |
| **`active_days_month_2`** | Distinct active listening days in **Month −2** (`59` to `30` days before `last_active_date`). |
| **`active_days_month_3`** | Distinct active listening days in **Month −3** (`89` to `60` days before `last_active_date`). |

#### Sample Data (Top 20 Rows by `final_inactive_days DESC`)

| `user_`<br>`name` | `first_active_`<br>`date` | `last_active_`<br>`date` | `total_active_`<br>`days` | `total_listen_`<br>`events` | `final_inactive_`<br>`days` | `previous_`<br>`gap_1` | `previous_`<br>`gap_2` | `previous_`<br>`gap_3` | `active_days_`<br>`month_1` | `active_days_`<br>`month_2` | `active_days_`<br>`month_3` |
| :--- | :--- | :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `Dtach` | `2006-01-01` | `2007-12-27` | `183` | `6,370` | `3,657` | `463` | `1` | `1` | `1` | `0` | `0` |
| `kcolebro` | `2008-02-07` | `2008-06-09` | `122` | `9,650` | `3,492` | `1` | `1` | `NULL` | `29` | `29` | `30` |
| `marionette` | `2008-02-07` | `2008-06-09` | `122` | `9,650` | `3,492` | `1` | `1` | `NULL` | `29` | `29` | `30` |
| `psi29a` | `2006-01-06` | `2008-06-16` | `411` | `26,348` | `3,485` | `6` | `23` | `17` | `5` | `6` | `15` |
| `lastfmisgarbage` | `2008-11-06` | `2009-01-04` | `4` | `135` | `3,283` | `56` | `NULL` | `NULL` | `1` | `3` | `NULL` |
| `white.thief` | `2008-07-31` | `2009-02-04` | `38` | `824` | `3,252` | `16` | `77` | `11` | `2` | `0` | `0` |
| `achmad` | `2008-02-22` | `2009-12-19` | `122` | `1,526` | `2,934` | `153` | `85` | `50` | `1` | `0` | `0` |
| `Hezair` | `2009-12-21` | `2010-02-04` | `13` | `160` | `2,887` | `8` | `1` | `1` | `10` | `NULL` | `NULL` |
| `knodalyte` | `2010-01-12` | `2010-03-14` | `4` | `26` | `2,849` | `58` | `NULL` | `NULL` | `2` | `0` | `NULL` |
| `slaypnir` | `2006-01-11` | `2010-04-03` | `50` | `1,876` | `2,829` | `1,478` | `1` | `1` | `3` | `0` | `0` |
| `zeron1` | `2010-05-04` | `2010-05-05` | `2` | `50` | `2,797` | `NULL` | `NULL` | `NULL` | `NULL` | `NULL` | `NULL` |
| `ro0sta` | `2010-04-29` | `2010-05-20` | `6` | `85` | `2,782` | `8` | `8` | `NULL` | `NULL` | `NULL` | `NULL` |
| `ninique` | `2008-06-29` | `2010-06-14` | `34` | `518` | `2,757` | `7` | `40` | `5` | `2` | `2` | `3` |
| `aviadklein` | `2009-08-03` | `2010-07-10` | `14` | `336` | `2,731` | `312` | `4` | `4` | `1` | `0` | `0` |
| `partybreaker` | `2008-12-29` | `2010-08-10` | `195` | `6,221` | `2,700` | `2` | `1` | `1` | `14` | `15` | `15` |
| `ventur40` | `2009-01-14` | `2010-10-28` | `218` | `14,213` | `2,621` | `41` | `40` | `1` | `2` | `1` | `2` |
| `CyberSkull` | `2008-09-23` | `2010-12-14` | `162` | `3,780` | `2,574` | `57` | `450` | `25` | `1` | `1` | `0` |
| `Shinisuryu` | `2010-08-13` | `2011-03-04` | `200` | `4,113` | `2,494` | `1` | `1` | `1` | `29` | `28` | `30` |
| `mathetes` | `2006-07-12` | `2011-04-25` | `494` | `10,353` | `2,442` | `4` | `8` | `5` | `7` | `13` | `18` |
| `Fooughhy` | `2009-02-01` | `2011-08-07` | `501` | `23,398` | `2,338` | `4` | `1` | `1` | `24` | `25` | `23` |

- Step 3 table documentation: [`docs/03_final_inactivity_and_disengagement_analysis.md`](docs/03_final_inactivity_and_disengagement_analysis.md)
- Reproducible Step 3 BigQuery SQL script: [`sql/04_step3_final_inactivity_analysis.sql`](sql/04_step3_final_inactivity_analysis.sql)
