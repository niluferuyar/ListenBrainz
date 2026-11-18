# Step 1: Dataset Scope, Yearly Listening Volume & Distinct Users

## 1. Full Unfiltered Dataset Overview (`1970–2018`)

> **Historical & Platform Context**: This dataset captures digital music listening histories mirroring the macro-evolution of modern audio tracking. Beyond `1970` Unix Epoch placeholders (missing temporal data) and a few fragmented early records, the timeline expands into a continuous stream around **2005–2006**—when **Audioscrobbler** (the underlying tracking engine) merged into **Last.fm** to popularise automated web-scrobbling. The legacy timeline has since been preserved and archived via **ListenBrainz**, an open-source platform launched by **MetaBrainz** in **2015** that natively supports the original Audioscrobbler protocol to safeguard user data ownership.

Before narrowing the analysis window, we profile the entire `listenbrainz1.listenbrainz.listen_analysis` BigQuery table:

- **Raw BigQuery Table**: `listenbrainz1.listenbrainz.listen_analysis` (Location: `US`)
- **Total Unfiltered Records**: **146,914,257**
- **Total Distinct Users (Unfiltered)**: **2,684**
- **Full Observed Timestamp Range**: `1970-01-01 00:00:00 UTC` to `2018-07-24 16:57:19 UTC`
- **Scoped BigQuery Analysis Table (`2006–2017` Inclusive)**: `listenbrainz1.listenbrainz.listen_analysis_filtered` — **138,695,873 records** (**94.41%** of all records) across **2,039 distinct users** (`2006-01-01 00:01:59 UTC` to `2017-12-31 23:59:54 UTC`)

| Column | Type | Description |
| :--- | :--- | :--- |
| `listened_at` | `TIMESTAMP` | UTC timestamp when the listen event occurred |
| `user_name` | `STRING` | Unique identifier / username of the listener |
| `artist_name` | `STRING` | Artist name |
| `release_name` | `STRING` | Album / release title |
| `track_name` | `STRING` | Track title |
| `tags` | `STRING` | Associated metadata tags |

---

## 2. Full-Timeframe Yearly Distribution (`1970–2018`)

The charts below show yearly listening volume (`record_count`) and active listener count (`distinct_users`) across the entire `1970–2018` dataset timeframe, highlighting the **2006–2017 scoped analysis window** against the excluded out-of-scope years (`1970`, `1991`, `2000`, `2004`, `2005`, and `2018`).

### 2.1 Yearly Listening Volume (`1970–2018`)
![Yearly Listening Volume (1970–2018)](../assets/figures/yearly_record_counts_modal.svg)

> Demonstrates steady growth in archived scrobbles across the 2006–2017 analysis window.  
> *Total dataset: 146,914,257 records (1970-01-01 to 2018-07-24) | Scoped window (2006–2017): 138,695,873 records (94.41%)*

### 2.2 Annual Distinct Users (`1970–2018`)
![Annual Distinct Users (1970–2018)](../assets/figures/yearly_distinct_users_modal.svg)

> Annual distinct user counts increased steadily throughout the 2006–2017 analysis window.  
> *Total dataset: 2,684 distinct users (1970–2018) | Scoped window (2006–2017): 2,039 distinct users*

### 2.3 Full Dataset Yearly Breakdown Table (`1970–2018`)

| Year | Record Count | % of Full Table (`146.91M`) | Distinct Users | % of All Users (`N = 2,684`) | Scope Status & Notes |
| :--- | ---: | ---: | ---: | ---: | :--- |
| **1970** | 369,886 | 0.25% | 310 | 11.55% | **Excluded** — Unix Epoch placeholder (`1970-01-01 00:00:00 UTC`) |
| **1991** | 8 | <0.01% | 6 | 0.22% | **Excluded** — Isolated sparse records |
| **2000** | 2 | <0.01% | 1 | 0.04% | **Excluded** — Isolated sparse records |
| **2004** | 1 | <0.01% | 1 | 0.04% | **Excluded** — Isolated sparse record |
| **2005** | 2,479,347 | 1.69% | 290 | 10.80% | **Excluded** — Partial initial ramp-up year (starts `2005-02-13`) |
| **2006** | **4,426,017** | **3.01%** | **441** | **16.43%** | **Included (`2006–2017` Scope)** — First complete calendar year |
| **2007** | **6,571,327** | **4.47%** | **635** | **23.66%** | **Included (`2006–2017` Scope)** |
| **2008** | **8,241,289** | **5.61%** | **802** | **29.88%** | **Included (`2006–2017` Scope)** |
| **2009** | **10,332,497** | **7.03%** | **943** | **35.13%** | **Included (`2006–2017` Scope)** |
| **2010** | **10,916,567** | **7.43%** | **1,034** | **38.52%** | **Included (`2006–2017` Scope)** |
| **2011** | **11,727,926** | **7.98%** | **1,109** | **41.32%** | **Included (`2006–2017` Scope)** |
| **2012** | **12,584,358** | **8.57%** | **1,197** | **44.60%** | **Included (`2006–2017` Scope)** |
| **2013** | **13,192,011** | **8.98%** | **1,289** | **48.03%** | **Included (`2006–2017` Scope)** |
| **2014** | **13,976,162** | **9.51%** | **1,402** | **52.24%** | **Included (`2006–2017` Scope)** |
| **2015** | **14,321,830** | **9.75%** | **1,516** | **56.48%** | **Included (`2006–2017` Scope)** |
| **2016** | **15,599,457** | **10.62%** | **1,612** | **60.06%** | **Included (`2006–2017` Scope)** |
| **2017** | **16,806,432** | **11.44%** | **1,893** | **70.53%** | **Included (`2006–2017` Scope)** — Final complete calendar year |
| **2018** | 5,369,140 | 3.65% | 1,987 | 74.03% | **Excluded** — Partial year (ends `2018-07-24 16:57:19 UTC`) |
| **Scoped Total (`2006–2017`)** | **138,695,873** | **94.41%** | **2,039** *(unique in scope)* | **75.97%** | **12 complete consecutive calendar years** |
| **Full Table Total (`1970–2018`)** | **146,914,257** | **100.00%** | **2,684** *(unique overall)* | **100.00%** | **Entire unfiltered dataset** |

---

## 3. Why the `2006–2017` Timeframe Was Chosen for Analysis

Inspecting the full `1970–2018` distribution reveals four distinct data quality and completeness considerations that motivate scoping the behavioral churn analysis to **2006–2017 (inclusive)**:

### 3.1 The 1970s Unix Epoch Placeholder (`369,886` Records)
There are **369,886 records** (across `310` distinct users) from `1970` timestamped at `1970-01-01 00:00:00 UTC` (Unix Epoch placeholder), after which the dataset jumps directly to `1991`.

> **What is the Unix Epoch?**
> `1970-01-01 00:00:00 UTC` is the starting point (time zero) of Unix time. Unix timestamps represent the number of seconds elapsed since `1 January 1970, 00:00:00 UTC`.
> For example:
> - `0` → `1970-01-01 00:00:00 UTC`
> - `1` → `1970-01-01 00:00:01 UTC`
> - `86400` → `1970-01-02 00:00:00 UTC`
>
> **Why are 369,886  ListenBrainz records showing this timestamp?**
> When a system has a missing, invalid, or uninitialised timestamp, it may store `0` instead of a valid timestamp. When that zero is converted into a datetime, it becomes `1970-01-01 00:00:00 UTC`. This is often called an **epoch-zero timestamp** or **Unix Epoch placeholder**.

Because these `1970` timestamps represent missing/uninitialised metadata rather than real 1970 listening activity, retaining them in a sequential inactivity gap calculation (`LEAD(active_date) - active_date`) would fabricate artificial `35+ year` inactivity gaps between `1970` and a user's actual modern listening history.

### 3.2 Sparse Pre-2005 Outliers (`1991`, `2000`, `2004`)
Following the `1970` epoch-zero records, the dataset jumps to `1991` and contains only **11 records in total** prior to `2005`:
- **1991**: `8` records (`6` distinct users)
- **2000**: `2` records (`1` distinct user)
- **2004**: `1` record (`1` distinct user)
- No records exist in `1971–1990`, `1992–1999`, or `2001–2003`.

### 3.3 Historical Platform Inflection (`2005–2006`) & Early Adoption Volume (`2005–2008`)
- **Macro-Evolution of Audio Scrobbling**: The dataset's expansion into a continuous stream between **2005 and 2006** directly reflects the history of digital music tracking—specifically the era when **Audioscrobbler** (the underlying tracking engine) merged into **Last.fm** to popularise automated web-scrobbling. These legacy histories were subsequently preserved and archived on **ListenBrainz** (launched by **MetaBrainz** in **2015** with native support for the original Audioscrobbler protocol).
- **Why `2006` Is the Natural Starting Boundary**: Meaningful, continuous listening data begins mid-February **2005** (`2,479,347` records across `290` users, starting `2005-02-13 10:15:05 UTC`), making `2005` a partial initial launch/onboarding year. **2006** (`4,426,017` records, `441` users) is therefore the **first complete calendar year** (`2006-01-01` through `2006-12-31`) following the Audioscrobbler/Last.fm inflection.
- Note that while **2005–2008** exhibit lower overall record counts (`2.48M` to `8.24M` listens/year) compared to mature platform years (`2009–2017`, which exceed `10.33M` listens/year), starting the scope at `2006-01-01` captures the full 12-year continuous growth trajectory across complete calendar years.

### 3.4 Truncated Partial Year in `2018` (`5,369,140` Records)
- Although `2018` reaches `1,987` distinct users, its listening volume drops sharply to **5,369,140 records** (down from `16,806,432` in `2017`) because data collection in the table ends mid-year on **`2018-07-24 16:57:19 UTC`**.
- Excluding the partial `2018` year avoids right-truncation distortion in annual comparisons and ensures our **2006–2017** scope consists exclusively of **12 complete calendar years** (**138,695,873 records**, or **94.41%** of the entire dataset).

---

## 4. Scoped Table Creation (`listen_analysis_filtered`) & Reproducible SQL
To ensure all downstream steps operate cleanly on the `2006–2017` (inclusive) scope, we materialise the filtered table `listenbrainz1.listenbrainz.listen_analysis_filtered`:

```sql
CREATE OR REPLACE TABLE `listenbrainz1.listenbrainz.listen_analysis_filtered` AS
SELECT *
FROM `listenbrainz1.listenbrainz.listen_analysis`
WHERE listened_at >= TIMESTAMP('2006-01-01 00:00:00 UTC')
  AND listened_at < TIMESTAMP('2018-01-01 00:00:00 UTC');
```

- **SQL Script**: [`sql/01_yearly_record_counts.sql`](../sql/01_yearly_record_counts.sql)
- **Full Dataset Yearly CSV (`1970–2018`)**: [`data/yearly_record_counts_full_1970_2018.csv`](../data/yearly_record_counts_full_1970_2018.csv)
- **Scoped Dataset Yearly CSV (`2006–2017`)**: [`data/yearly_record_counts_2006_2017.csv`](../data/yearly_record_counts_2006_2017.csv)
