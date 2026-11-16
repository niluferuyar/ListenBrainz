# Step 3: Final Inactivity & Pre-Disengagement Behaviour Analysis

## 1. Objective & Relationship to Step 2
Step 2 examined **completed inactivity gaps** (`inactive_days >= 1` bounded on both sides by observed listening days) across `N = 1,972` returning users and established two contrasting facts:
1. **Routine Breaks Are Short**: **90%** of users have a typical (median) completed gap of **5 days or less** (`P50 = 1 day`, `P99 = 22.4 days`).
2. **Multi-Month Returns Are Common**: Over the 12-year observation window (`2006–2017`), **50.25%** of users (`991` users) returned after a break of at least **60 days**, **43.26%** (`853` users) returned after at least **90 days**, and **18.66%** (`368` users) returned after at least **365 days**.

Because completed gaps alone show that long absences frequently end in an eventual return, Step 3 extends the analysis to **every user's final observed inactivity period** (up to the `2017-12-31` observation cutoff) and the **listening behaviour immediately preceding their final observed listening date**. Specifically, Step 3 investigates five exploratory questions without imposing a premature churn threshold or classifying users as churned:
1. How long have users been inactive at the end of the `2006–2017` observation period (`final_inactive_days`)?
2. How does each user's right-censored final inactivity gap compare with their three most recent completed gaps (`previous_gap_3`, `previous_gap_2`, `previous_gap_1`) and their historical maximum completed gap (`user_max_completed_gap`)?
3. Does active listening frequency decline across the three consecutive 30-day windows (`Month −3`, `Month −2`, `Month −1`) preceding each user's last observed listening date?
4. How does recent listening frequency compare against a non-overlapping 365-day historical baseline (`historical_active_days_per_30`)?
5. Do users with longer final incomplete inactivity durations exhibit distinct pre-disengagement frequency patterns or prior hiatus histories compared with users who have short final gaps?

---

## 2. Data Source & Eligible User Populations
All Step 3 metrics are derived from the scoped BigQuery table `listenbrainz1.listenbrainz.listen_analysis_filtered` (`2006-01-01` to `2017-12-31` inclusive; `138,695,873` listening records across `2,039` distinct users).

Unlike Step 2—which restricted analysis to the `1,972` users with at least one completed inactivity gap (`inactive_days >= 1`)—**Step 3 retains all `2,039` scoped users** in the master user-level analytical table (`listenbrainz1.listenbrainz.step3_user_disengagement_analysis`). Because different behavioral comparisons require different minimum observation spans or gap histories, each analysis reports its exact eligible denominator:

| Analysis / Measurement | Eligibility Criterion | Eligible Users (`N`) | Excluded / Null (`N`) | Reason for Exclusion / Null |
| :--- | :--- | ---: | ---: | :--- |
| **Final Incomplete Inactivity (`final_inactive_days`)** | All scoped users (`2006–2017`) | **2,039** *(100.00%)* | **0** | None — all scoped users have a `last_active_date`. |
| **Most Recent Completed Gap (`previous_gap_1`)** | `completed_gap_count >= 1` | **1,972** *(96.71%)* | **67** | `25` single-day users (`total_active_days = 1`) + `42` unbroken consecutive-day users (`inactive_days = 0` only). |
| **Second-Most-Recent Completed Gap (`previous_gap_2`)** | `completed_gap_count >= 2` | **1,947** *(95.49%)* | **92** | `67` users with `0` gaps + `25` users with exactly `1` completed gap. |
| **Third-Most-Recent Completed Gap (`previous_gap_3`)** | `completed_gap_count >= 3` | **1,913** *(93.82%)* | **126** | `92` users with `< 2` gaps + `34` users with exactly `2` completed gaps. |
| **Month −1 Listening Frequency (`active_days_month_1`)** | `observed_span_days >= 29` (`has_month_1_history`) | **1,958** *(96.03%)* | **81** | User's `first_active_date` is `< 29` days before `last_active_date` (unobserved pre-history). |
| **Month −2 Listening Frequency (`active_days_month_2`)** | `observed_span_days >= 59` (`has_month_2_history`) | **1,925** *(94.41%)* | **114** | User's `first_active_date` is `< 59` days before `last_active_date`. |
| **Full Final 3-Month Trajectory (`Month −3`, `Month −2`, `Month −1`)** | `observed_span_days >= 89` (`has_full_recent_history`) | **1,890** *(92.69%)* | **149** | User's `first_active_date` is `< 89` days before `last_active_date`. |
| **Historical 365-Day Baseline Comparison (`historical_active_days_per_30`)** | `observed_span_days >= 454` (`has_full_baseline_history`) | **1,700** *(83.37%)* | **339** | User's `first_active_date` is `< 454` days before `last_active_date` (`149` lack 90d recent history; `190` have partial `1–364d` baseline). |

---

## 3. Metric Definitions & Non-Overlapping Window Architecture
For each user with first observed active UTC date `first_active_date` and last observed active UTC date `last_active_date`:

1. **Final Incomplete Inactivity Gap (`final_inactive_days`)**:
   - Measured relative to the observation cutoff **`2017-12-31`**:
     ```sql
     final_inactive_days = DATE_DIFF(DATE '2017-12-31', last_active_date, DAY)
     ```
   - Users who listened on `2017-12-31` have `final_inactive_days = 0`. Users who last listened on `2017-12-30` were inactive on `2017-12-31` (`final_inactive_days = 1`).
   - Because listening activity after `2017-12-31` is unobserved in the scoped dataset, `final_inactive_days` is **right-censored** and represents a lower bound on the user's eventual absence duration—not proof of permanent churn.
2. **Last Three Completed Inactivity Gaps (`previous_gap_3`, `previous_gap_2`, `previous_gap_1`)**:
   - Qualifying completed gaps (`inactive_days = DATE_DIFF(next_active_date, active_date, DAY) - 1 >= 1`) are ordered chronologically per user. The three most recent completed gaps prior to `last_active_date` are extracted as `previous_gap_3` (third-most-recent), `previous_gap_2` (second-most-recent), and `previous_gap_1` (most recent).
3. **Final Three Months Listening Frequency (`Month −3`, `Month −2`, `Month −1`)**:
   - Three consecutive, non-overlapping 30-day calendar windows anchored to each user's `last_active_date`:
     - **Month −3**: `[DATE_SUB(last_active_date, INTERVAL 89 DAY), DATE_SUB(last_active_date, INTERVAL 60 DAY)]` (89 to 60 days prior; range `0–30` active days).
     - **Month −2**: `[DATE_SUB(last_active_date, INTERVAL 59 DAY), DATE_SUB(last_active_date, INTERVAL 30 DAY)]` (59 to 30 days prior; range `0–30` active days).
     - **Month −1**: `[DATE_SUB(last_active_date, INTERVAL 29 DAY), last_active_date]` (29 days prior through `last_active_date`; range `1–30` active days because `last_active_date` is active by definition).
   - If a window extends before `first_active_date`, its value is set to `NULL` so unobserved pre-onboarding time is never conflated with zero listening activity.
4. **Non-Overlapping 365-Day Historical Baseline (`historical_active_days`, `historical_active_days_per_30`)**:
   - Defined over the 365 calendar days immediately preceding `Month −3`:
     - **Historical Baseline Window**: `[DATE_SUB(last_active_date, INTERVAL 454 DAY), DATE_SUB(last_active_date, INTERVAL 90 DAY)]` (`454 - 90 + 1 = 365` days).
     - Normalised 30-day rate: `historical_active_days_per_30 = ROUND(historical_active_days * 30.0 / 365.0, 2)`.
   - Computed strictly for users with `has_full_baseline_history = TRUE` (`first_active_date <= DATE_SUB(last_active_date, INTERVAL 454 DAY)`, `N = 1,700` users) and set to `NULL` otherwise.

---

## 4. Persistent BigQuery Deliverables & Schemas
All Step 3 tables are persisted in `listenbrainz1.listenbrainz` alongside the existing Step 1 and Step 2 tables (which remain untouched):

1. **`listenbrainz1.listenbrainz.step3_user_disengagement_analysis`** (`2,039` rows, 1 row per user):
   - Core fields: `user_name`, `first_active_date`, `last_active_date`, `observed_span_days`, `total_active_days`, `total_listen_events`, `final_inactive_days`, `final_inactivity_band`, `previous_gap_3`, `previous_gap_2`, `previous_gap_1`, `active_days_month_3`, `active_days_month_2`, `active_days_month_1`, `historical_active_days`, `historical_active_days_per_30`, `completed_gap_count`, `user_median_completed_gap`, `user_max_completed_gap`, `has_month_1_history`, `has_month_2_history`, `has_month_3_history`, `has_full_recent_history`, `has_full_baseline_history`, `recent_90d_active_days`, `recent_avg_active_days_per_30`, `month_1_vs_month_3_diff`, `month_1_vs_baseline_diff`, `recent_avg_vs_baseline_diff`, `final_gap_vs_prev_gap_1_diff`, `final_gap_exceeds_user_max`.
2. **`listenbrainz1.listenbrainz.step3_final_inactivity_summary_stats`** (`4` rows; exported to [`data/step3_final_inactivity_summary_stats.csv`](../data/step3_final_inactivity_summary_stats.csv)):
   - Full percentile and summary statistics for `final_inactive_days` (`N = 2,039`), `previous_gap_3` (`N = 1,913`), `previous_gap_2` (`N = 1,947`), and `previous_gap_1` (`N = 1,972`).
3. **`listenbrainz1.listenbrainz.step3_frequency_comparison_by_band`** (`5` rows; exported to [`data/step3_frequency_comparison_by_band.csv`](../data/step3_frequency_comparison_by_band.csv)):
   - Completed gap history, recent 3-month listening frequency, and 365-day baseline comparisons across the 5 exploratory `final_inactivity_band` groups.
4. **`listenbrainz1.listenbrainz.step3_frequency_comparison_by_baseline_tier`** (`3` rows; exported to [`data/step3_frequency_comparison_by_baseline_tier.csv`](../data/step3_frequency_comparison_by_baseline_tier.csv)):
   - Recent listening frequency and final inactivity duration grouped by historical baseline regularity tier (`Infrequent <10d`, `Moderate 10–19.99d`, `Regular/Heavy 20–30d`, `N = 1,700`).

---

## 5. Exploratory Behavioural Analysis

### 5.1 Final Incomplete Inactivity Distribution (`N = 2,039` Users)
Across all `2,039` scoped users as of `2017-12-31`, `final_inactive_days` spans from **0 days** to **3,657 days** (~10 years), with a **median (`P50`) of 8 days** and a mean of **130.5 days** (`SD = 381.8 days`):
- Nearly one-third of all users (**32.81%**, `669` users) were active on the final day of the observation window (`2017-12-31`, `final_inactive_days = 0`), and nearly half (**49.29%**, `1,005` users) were active within the final week (`0–7` days).
- Nearly three-fifths (**59.83%**, `1,220` users) fall into the **`0–29 days`** band, whereas **7.16%** (`146` users) have been absent for **365+ days** (`4.61%` or `94` users for `>= 730` days).
- **Important Data-Collection Observation (`90–179 days` Band)**: Exactly **20.70%** (`422` users) have a final incomplete gap in the **`90–179 days`** band (`last_active_date` between July and September 2017: `131` users in July 2017, `188` in August 2017, and `97` in September 2017), compared with only **2.55%** (`52` users) across the entire six-month **`180–364 days`** window (January to June 2017). As shown in Section 5.5 below, these `422` users were listening at peak daily rates (**25 median active days/month**) right up to their final recorded date, pointing to an **archive/scrobble export snapshot cutoff in Q3 2017** for a subset of users rather than behavioral disengagement.

| Final Incomplete Inactivity Metric (`N = 2,039` Users) | Value |
| :--- | ---: |
| **Minimum (`last_active_date = 2017-12-31`)** | **0 days** *(669 users, 32.81%)* |
| **P25** | **0 days** |
| **Median (`P50`)** | **8 days** |
| **P75** | **123 days** |
| **P90** | **171 days** |
| **P95** | **660 days** |
| **P99** | **2,285.5 days** |
| **Maximum** | **3,657 days** |
| **Mean (SD)** | **130.5 days** *(SD = 381.8 days)* |

| Exploratory Final Inactivity Band (as of 31 Dec 2017) | Share of Scoped Users (%) | Number of Users (`N = 2,039`) | Median Final Gap in Band |
| :--- | ---: | ---: | ---: |
| **`0–29 days`** *(active in Dec 2017)* | **59.83%** | **1,220** | **0 days** |
| **`30–89 days`** *(last active Oct–Nov 2017)* | **9.76%** | **199** | **65 days** |
| **`90–179 days`** *(last active Jul–Sep 2017)* | **20.70%** | **422** | **141 days** |
| **`180–364 days`** *(last active Jan–Jun 2017)* | **2.55%** | **52** | **256 days** |
| **`365+ days`** *(last active in 2006–2016)* | **7.16%** | **146** | **929 days** |

![Step 3: Distribution of Final Incomplete Inactivity Gaps](../assets/figures/step3_final_inactivity_distribution.svg)

---

### 5.2 Final Incomplete Gap vs. Last Three Completed Inactivity Gaps
Comparing each user's three most recent completed gaps (`previous_gap_3`, `previous_gap_2`, `previous_gap_1`) against their right-censored `final_inactive_days` reveals:
1. **Upper-Tail Widening on the Final Completed Gap (`previous_gap_1`)**:
   - Across `previous_gap_3` (`N = 1,913`) and `previous_gap_2` (`N = 1,947`), the median completed gap is **1 day** (`P75 = 3 days`, `P90 = 9d` and `11d`, `P95 = 26.4d` and `28.4d`).
   - On the most recent completed gap (`previous_gap_1`, `N = 1,972`), the median nudges to **2 days** (`P75 = 4 days`), while the upper tail nearly doubles: `P90` increases to **16 days**, `P95` increases to **53.9 days**, and the mean rises from **9.5 days** (`previous_gap_2`) to **23.5 days** (`previous_gap_1`).
2. **Monotonic Widening Across Completed Gaps Is Rare**:
   - Among the `1,913` users with at least three completed gaps, only **8.15%** (`156` users) experienced strictly increasing gap lengths (`previous_gap_3 < previous_gap_2 < previous_gap_1`).
   - Roughly one-third had `previous_gap_1 > previous_gap_3` (**36.28%**, `694` users), one-third had identical gap lengths `previous_gap_1 = previous_gap_3` (**34.55%**, `661` users—predominantly daily listeners with 1-day gaps), and **29.17%** (`558` users) had `previous_gap_1 < previous_gap_3`.
3. **Most Users' Final Incomplete Gaps Have Not Exceeded Their Historical Maximum Completed Gap**:
   - Among the `1,972` users with completed-gap history, `final_inactive_days` exceeds `previous_gap_1` for **53.14%** (`1,048` users) and exceeds the user's own median completed gap (`user_median_completed_gap`) for **58.06%** (`1,145` users).
   - However, `final_inactive_days` exceeds the user's **longest previously completed gap (`user_max_completed_gap`)** for only **27.18%** (`536` users)—meaning **72.82%** (`1,436` users) have already returned from a completed break at least as long as their current final absence.
4. **The `67` Users Excluded from Step 2 (`completed_gap_count = 0`)**:
   - **25 single-day users** (`total_active_days = 1`): `final_inactive_days` ranges from `7` to `2,275` days (mean `230.0` days; `4` in `0–29d`, `9` in `30–89d`, `7` in `90–179d`, `3` in `180–364d`, `2` in `365+d`).
   - **42 unbroken consecutive-day users** (`total_active_days` from `2` to `568` days, mean `90.9` consecutive active days with zero `>= 1d` breaks): `15` are in `0–29d`, `9` in `30–89d`, `15` in `90–179d` (stopped mid-streak at the Q3 2017 snapshot), `1` in `180–364d`, and `2` in `365+d`.

| Gap Measurement | Eligible Users (`N`) | Median (`P50`) | `P75` | `P90` | `P95` | `P99` | Max | Mean (SD) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Third-Most-Recent Completed Gap (`previous_gap_3`)** | **1,913** | **1 day** | **3 days** | **9 days** | **26.4 days** | **256.7 days** | **1,534 days** | **11.9d** *(72.2d)* |
| **Second-Most-Recent Completed Gap (`previous_gap_2`)** | **1,947** | **1 day** | **3 days** | **11 days** | **28.4 days** | **158.1 days** | **1,076 days** | **9.5d** *(50.6d)* |
| **Most Recent Completed Gap (`previous_gap_1`)** | **1,972** | **2 days** | **4 days** | **16 days** | **53.9 days** | **463.6 days** | **3,394 days** | **23.5d** *(159.9d)* |
| **Final Incomplete Inactivity Gap (`final_inactive_days`)* ** | **2,039** | **8 days** | **123 days** | **171 days** | **660 days** | **2,285.5 days** | **3,657 days** | **130.5d** *(381.8d)* |

*\*Note: `final_inactive_days` is right-censored at `2017-12-31` and includes `0`-day gaps (`669` users active on `2017-12-31`), whereas completed gaps are strictly positive (`>= 1` day).*

![Step 3: Final Incomplete Gap vs. Last Three Completed Inactivity Gaps](../assets/figures/step3_final_vs_previous_gaps.svg)

---

### 5.3 Listening Frequency During the Final Three Months (`N = 1,890` Users)
Among the **1,890 users** with a fully observable 90-day window preceding `last_active_date` (`observed_span_days >= 89`), aggregate listening frequency across `Month −3`, `Month −2`, and `Month −1` is **remarkably stable rather than declining**:
- **Median active days per 30-day window** holds constant at **21 days** across all three windows (`Month −3`: `21d`, `Month −2`: `21d`, `Month −1`: `21d`; interquartile range `8–28d` in `Month −3`, `9–28d` in `Month −2`, and `10–28d` in `Month −1`).
- **Mean active days per 30-day window** edges slightly upward from **18.08 days** (`Month −3`) and **18.23 days** (`Month −2`) to **18.90 days** (`Month −1`), with a mean `Month −1 − Month −3` difference of **+0.82 active days** (median difference **0 days**).
- **Why `Month −1` Is Slightly Higher on Average (Anchoring Effect)**: Because `Month −1` is anchored to end on `last_active_date`, every user is guaranteed to have **at least 1 active day** in `Month −1` (`1–30` active days). By contrast, `Month −3` and `Month −2` can contain `0` active days if a user was in the middle of a multi-month hiatus before returning briefly near `last_active_date` (**6.40%** or `121` users had `0` active days in both `Month −3` and `Month −2` before their final active burst in `Month −1`).
- **Trajectory Breakdown (`N = 1,890`)**:
  - **Strict Monotonic Decline (`Month −3 > Month −2 > Month −1`)**: Only **11.85%** (`224` users).
  - **Any Net Decline (`Month −1 < Month −3`)**: **36.61%** (`692` users).
  - **Unchanged (`Month −1 = Month −3`)**: **16.14%** (`305` users), with **34.23%** (`647` users) remaining within `±2` active days across all three months.
  - **Net Increase (`Month −1 > Month −3`)**: **47.25%** (`893` users).

| Final 3-Month Window (`N = 1,890` Eligible Users) | Relative Window (Days Before `last_active_date`) | Mean Active Days (SD) | `P25` | Median (`P50`) | `P75` | Min–Max |
| :--- | :--- | ---: | ---: | ---: | ---: | ---: |
| **Month −3** | `89` to `60` days prior | **18.08 days** *(10.71)* | **8 days** | **21 days** | **28 days** | `0–30 days` |
| **Month −2** | `59` to `30` days prior | **18.23 days** *(10.47)* | **9 days** | **21 days** | **28 days** | `0–30 days` |
| **Month −1** | `29` to `0` days prior *(includes `last_active_date`)* | **18.90 days** *(9.79)* | **10 days** | **21 days** | **28 days** | `1–30 days` |
| **3-Month Average (`recent_avg_active_days_per_30`)** | `89` to `0` days prior *(normalised per 30d)* | **18.40 days** *(9.55)* | **10.0 days** | **20.67 days** | **27.0 days** | `0.33–30 days` |

---

### 5.4 Recent Listening Frequency vs. 365-Day Historical Baseline (`N = 1,700` Users)
Comparing the final three months against the non-overlapping **365-day historical baseline** (`454` to `90` days before `last_active_date`, `N = 1,700` eligible users) shows no population-wide pre-disengagement drop:
- Across all `1,700` baseline-eligible users, the historical baseline averages **17.50 active days per 30 days** (median **19.15 days**, corresponding to `233` active days per year), while the final three months average **17.96 days** (`Month −3`), **18.14 days** (`Month −2`), and **18.83 days** (`Month −1`), with a 3-month recent average of **18.31 active days per 30 days** (median **20.67 days**).
- **Proportion Below Historical Baseline**:
  - **40.94%** (`696` / `1,700` users) had a 3-month recent average below their historical 365-day baseline rate.
  - **37.12%** (`631` / `1,700` users) had fewer active days in `Month −1` than their historical baseline rate, and only **13.65%** (`232` / `1,700` users) experienced a drop of **5 or more active days** in `Month −1` relative to their historical baseline.
  - Only **1.88%** (`32` / `1,700` users) exhibited a consistent multi-step decline from baseline through all three final months (`Baseline > Month −3 > Month −2 > Month −1`).
- **Stratification by Historical Regularity Tier (`N = 1,700`)**:
  - **Regular / Heavy Listeners (`20–30 active days/30d`, `N = 804`, `47.29%`)**: Maintain near-daily engagement right up to `last_active_date` (Baseline mean **25.95d**, `Month −3`: **25.70d**, `Month −2`: **25.61d**, `Month −1`: **25.52d**; medians `26.30d -> 28d -> 27d -> 27d`). Their median `final_inactive_days` is **1 day**, and only **1.24%** (`10` users) have a final absence of `365+` days.
  - **Moderate Listeners (`10–19.99 active days/30d`, `N = 465`, `27.35%`)**: Also remain stable (Baseline mean **15.48d**, `Month −3`: **16.00d**, `Month −2`: **15.72d**, `Month −1`: **16.66d**; medians `15.78d -> 17d -> 17d -> 17d`). Their median `final_inactive_days` is **4 days**, and **6.45%** (`30` users) have a final absence of `365+` days.
  - **Historically Infrequent Listeners (`< 10 active days/30d`, `N = 431`, `25.35%`)**: Average only **3.92 active days per 30d** during their 365-day baseline (median **3.29d**), rising to **5.63d -> 6.82d -> 8.70d** across `Month −3 -> Month −2 -> Month −1` due to conditioning on their final active burst. Crucially, these historically infrequent users have a median `final_inactive_days` of **48 days** (mean **267.6 days**) and account for **66.39%** (`79` of `119`) of all baseline-eligible users absent for `365+` days!

| Historical Regularity Tier (`N = 1,700`) | Users (`N`, `%`) | Baseline per 30d (Mean / Med) | Month −3 (Mean / Med) | Month −2 (Mean / Med) | Month −1 (Mean / Med) | Recent Avg vs. Baseline Diff | Recent Avg < Baseline (%) | Final Gap (Med / Mean) | Final Gap `>= 365d` (%) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **1. Infrequent (`< 10d / 30d`)** | **431** *(25.35%)* | **3.92d** / 3.29d | **5.63d** / 3d | **6.82d** / 4d | **8.70d** / 6d | **+3.13d** *(+1.51d)* | **29.93%** | **48d** / 267.6d | **18.33%** *(79u)* |
| **2. Moderate (`10–19.99d / 30d`)** | **465** *(27.35%)* | **15.48d** / 15.78d | **16.00d** / 17d | **15.72d** / 17d | **16.66d** / 17d | **+0.65d** *(+1.26d)* | **44.52%** | **4d** / 95.7d | **6.45%** *(30u)* |
| **3. Regular / Heavy (`20–30d / 30d`)** | **804** *(47.29%)* | **25.95d** / 26.30d | **25.70d** / 28d | **25.61d** / 27d | **25.52d** / 27d | **-0.33d** *(+0.08d)* | **44.78%** | **1d** / 52.0d | **1.24%** *(10u)* |
| **All Baseline-Eligible Users** | **1,700** *(100.0%)* | **17.50d** / 19.15d | **17.96d** / 21d | **18.14d** / 21d | **18.83d** / 21d | **+0.81d** *(+0.41d)* | **40.94%** | **6d** / 118.6d | **7.00%** *(119u)* |

![Step 3: Historical Baseline vs. Final Three Months Listening Frequency](../assets/figures/step3_historical_vs_recent_frequency.svg)

---

### 5.5 Behavioural Differences by Final Inactivity Duration Band
Comparing pre-disengagement listening frequency and completed-gap histories across the five exploratory `final_inactivity_band` groups uncovers a **structural dichotomy** between users with shorter/intermediate final absences (`0–179 days`) and those with long final absences (`180–364 days` and `365+ days`):
1. **Long-Absence Users (`180–364d` and `365+d`) Were Chronically Low-Frequency, Long-Hiatus Listeners Long Before Their Final Activity**:
   - Users in the **`180–364 days`** (`52` users) and **`365+ days`** (`146` users) bands did **not** gradually decay from 20+ active days/month down to zero over their final 90 days. Instead, their 365-day historical baseline was already low—averaging **7.60 active days/30d** (median **4.03d**) for `180–364d` and **7.67 active days/30d** (median **4.60d**) for `365+d`—compared with **18.68–19.24 active days/30d** (medians **20.22–22.19d**) for the `0–29d` and `90–179d` bands.
   - Across `Month −3 -> Month −2 -> Month −1`, users in the **`365+ days`** band averaged **6.91 -> 7.35 -> 7.98 active days** (medians **1d -> 2d -> 3d**), and users in **`180–364 days`** averaged **8.89 -> 7.98 -> 9.09 active days** (medians **4d -> 5d -> 8d**).
2. **Long-Absence Users Have a Strong History of Returning From Multi-Month & Multi-Year Breaks**:
   - **77.08%** (`37/48`) of completed-gap users in the `180–364d` band and **73.24%** (`104/142`) in the `365+d` band had **previously completed and returned from an inactivity gap of `>= 90` days** (vs. **39.80%** in `0–29d` and **38.25%** in `90–179d`).
   - Even more strikingly, **50.00%** (`24/48`) of users in `180–364d` and **34.51%** (`49/142`) in `365+d` had previously returned from a completed gap of **at least 1 full year (`>= 365` days)**, with median `user_max_completed_gap` values of **330.5 days** and **231.5 days** respectively (vs. **50 days** in `0–29d`).
3. **The `90–179 days` Band (`422` Users) Mirrors Active Daily Listeners (`0–29 days`)**:
   - Users in `90–179 days` (whose last recorded listen occurred in July–September 2017) had the **highest** historical baseline (mean **19.24d**, median **22.19d**) and the **highest** recent 3-month engagement (`Month −3`: **20.22d**, `Month −2`: **20.15d**, `Month −1`: **21.46d**; medians **25d -> 24.5d -> 25d**), confirming that their cessation in Q3 2017 was abrupt (consistent with a batch scrobble import/export cutoff) rather than preceded by behavioral decay.

| Final Inactivity Band | Total Users (`N`, `%`) | Median `user_max` Gap | Prior `>= 90d` Gap (%) | Prior `>= 365d` Gap (%) | Final > `user_max` (%) | Baseline per 30d (Mean / Med) | Month −3 (Mean / Med) | Month −2 (Mean / Med) | Month −1 (Mean / Med) |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **`0–29 days`** | **1,220** *(59.83%)* | **50 days** | **39.80%** | **16.07%** | **3.08%** | **18.68d** / 20.22d | **19.52d** / 22d | **19.67d** / 22d | **20.06d** / 22d |
| **`30–89 days`** | **199** *(9.76%)* | **70 days** | **44.75%** | **22.65%** | **44.75%** | **15.94d** / 17.34d | **14.68d** / 15d | **15.38d** / 17d | **16.52d** / 18d |
| **`90–179 days`** | **422** *(20.70%)* | **46 days** | **38.25%** | **15.25%** | **69.00%** | **19.24d** / 22.19d | **20.22d** / 25d | **20.15d** / 24.5d | **21.46d** / 25d |
| **`180–364 days`** | **52** *(2.55%)* | **330.5 days** | **77.08%** | **50.00%** | **43.75%** | **7.60d** / 4.03d | **8.89d** / 4d | **7.98d** / 5d | **9.09d** / 8d |
| **`365+ days`** | **146** *(7.16%)* | **231.5 days** | **73.24%** | **34.51%** | **85.21%** | **7.67d** / 4.60d | **6.91d** / 1d | **7.35d** / 2d | **7.98d** / 3d |

![Step 3: Pre-Disengagement Listening Frequency by Final Inactivity Band](../assets/figures/step3_frequency_by_inactivity_band.svg)

---

## 6. Data Validation & Manual Spot-Check Verification
All required data integrity checks were executed on `listenbrainz1.listenbrainz.step3_user_disengagement_analysis`:
- **Population Completeness & Uniqueness**: `COUNT(*) = 2,039` and `COUNT(DISTINCT user_name) = 2,039` (100% of scoped users retained; `1,972` with `>= 1` completed gap + `25` single-day users + `42` unbroken consecutive-day users).
- **Non-Negative Final Gaps & Positive Completed Gaps**: `MIN(final_inactive_days) = 0`, `MAX(final_inactive_days) = 3,657` (`0` negative values); `MIN(previous_gap_1) = 1`, `MIN(previous_gap_2) = 1`, `MIN(previous_gap_3) = 1` (`0` completed gaps `< 1` day).
- **Window Bounds & Non-Overlap**: `Month −3` (`[last - 89, last - 60]`), `Month −2` (`[last - 59, last - 30]`), `Month −1` (`[last - 29, last]`), and the 365-day historical baseline (`[last - 454, last - 90]`) are mutually exclusive and bounded within `[0, 30]` active days per 30-day window (`max_m1_days = 30`, `max_m2_days = 30`, `max_m3_days = 30`).
- **Pre-History Masking**: `0` unmasked values when `has_month_3_history = FALSE` or `has_full_baseline_history = FALSE` (unobserved pre-history is strictly `NULL`, never `0`).
- **Manual Spot-Checks Against Raw Listening Records (`listen_analysis_filtered`)**:

| User (`user_name`) | Cohort / Validation Case | First Active | Last Active | Final Gap (`final_inactive_days`) | Completed Gaps (`count`: `gap_3`, `gap_2`, `gap_1`) | `Month −3 / −2 / −1` Active Days | 365d Baseline (`days` / `per 30d`) |
| :--- | :--- | :--- | :--- | ---: | :--- | :--- | :--- |
| **`00dani`** | `0–29 days` band (full baseline) | `2016-03-29` | `2017-12-24` | **7 days** | `86` gaps: `4d`, `3d`, `6d` | `6d / 2d / 6d` | `113d` (**9.29 / 30d**) |
| **`2ywn3`** | `90–179 days` band (Q3 2017 cutoff) | `2016-01-01` | `2017-08-28` | **125 days** | `5` gaps: `1d`, `1d`, `2d` | `30d / 30d / 30d` | `365d` (**30.00 / 30d**) |
| **`Andrewm_b9`** | `0` completed gaps (consecutive-day streak, partial baseline) | `2016-12-25` | `2017-08-05` | **148 days** | `0` gaps: `NULL`, `NULL`, `NULL` | `30d / 30d / 30d` | `NULL` *(span 223d < 454d)* |
| **`BigJensen`** | `1` completed gap (800 active days in 801d span) | `2015-05-21` | `2017-07-29` | **155 days** | `1` gap: `NULL`, `NULL`, `1d` | `30d / 29d / 30d` | `365d` (**30.00 / 30d**) |
| **`-andor-`** | `365+ days` band (intermittent returner) | `2006-03-27` | `2015-07-23` | **892 days** | `373` gaps: `24d`, `7d`, `210d` | `0d / 0d / 1d` | `24d` (**1.97 / 30d**) |

---

## 7. Analytical Synthesis: Observed Findings, Interpretations & Hypotheses

### 7.1 Observed Findings *(Directly Supported by the Data)*
1. **Concentration of Short Final Gaps Alongside a Multi-Year Tail**: Across `N = 2,039` users as of `2017-12-31`, `32.81%` (`669` users) were active on the cutoff day (`0` days), `50.27%` (`1,025` users) were active within `8` days (`P50 = 8 days`), `59.83%` (`1,220` users) had a final gap of `0–29` days, and `7.16%` (`146` users) had a final gap of `365+` days.
2. **Final Gaps Rarely Exceed Users' Own Historical Maximum Completed Gaps**: For **72.82%** (`1,436` / `1,972`) of users with completed-gap history, their right-censored `final_inactive_days` is shorter than or equal to a completed gap from which they previously returned (`user_max_completed_gap`). However, the most recent completed gap (`previous_gap_1`) exhibits upper-tail widening (`P90 = 16d`, `P95 = 53.9d`, mean `23.5d`) compared with `previous_gap_2` (`P90 = 11d`, `P95 = 28.4d`, mean `9.5d`).
3. **Absence of a Population-Wide Pre-Disengagement Frequency Decay**: Across `N = 1,890` users with full 90-day recent history, median listening frequency is `21 active days` in `Month −3`, `21 active days` in `Month −2`, and `21 active days` in `Month −1`. Across `N = 1,700` users with a full 365-day baseline, only **11.85%** (`224/1,890`) show a strict monotonic decline across the final three months, and only **1.88%** (`32/1,700`) decline monotonically from their 365-day baseline through `Month −3`, `Month −2`, and `Month −1`.
4. **Long Final Absences (`180–364d` and `365+d`) Are Strongly Associated with Chronic Low-Frequency Listening and Prior Long Hiatuses**: Users in the `180–364d` and `365+d` final inactivity bands had low historical baseline engagement (**7.60** and **7.67 mean active days/30d**, medians **4.03d** and **4.60d**) and high rates of prior `>= 90` day completed gaps (**77.08%** and **73.24%**, vs. **39.80%** for `0–29d` users).
5. **Q3 2017 Clustering in the `90–179 days` Band**: Exactly `422` users (`20.70%`) had their last recorded activity in July–September 2017 (`90–179` days before `2017-12-31`) despite maintaining peak daily engagement (**25 median active days/month** across `Month −3`, `Month −2`, and `Month −1`), whereas only `52` users (`2.55%`) stopped during the entire preceding six-month window (`180–364` days, Jan–Jun 2017).

### 7.2 Interpretations *(Reasonable Analytical Explanations Consistent with the Findings)*
1. **Abrupt Cessation vs. Gradual Tapering**: In scrobbling/listening telemetry, stops in recorded activity are predominantly **abrupt** rather than preceded by a multi-month tapering of active listening days. Regular listeners typically record `22–28` active days per 30-day window right up to their final recorded day.
2. **Baseline Regularity and Prior Hiatus History Differentiate Long-Absence Users Better Than Short-Term Slope**: Whether a user accumulates a `180+` or `365+` day final absence is much more strongly associated with their **long-term baseline cadence** (`< 10` active days/30d and prior `>= 90d` completed gaps) than with a negative slope between `Month −3` and `Month −1`.
3. **End-of-Window Anchoring Artifact**: Anchoring `Month −1` on `last_active_date` guarantees at least one active listening day in `Month −1`, which mechanically lifts `Month −1` above `Month −3` / `Month −2` for intermittent users who were returning from a multi-month gap right before `last_active_date`.

### 7.3 Hypotheses & Methodological Limitations Requiring Further Investigation
1. **Hypothesis — Q3 2017 Import / Sync Cutoff (`90–179 days` Band)**: The concentration of `422` highly active users (`25` median active days/month) whose last recorded listen falls between July and September 2017 likely reflects either (a) a batch import/snapshot date when those users' historical Last.fm archives were migrated into ListenBrainz, or (b) an external scrobbler/API token disconnection rather than a behavioural decision to stop listening to music.
2. **Hypothesis — Scrobbler Disconnection vs. True Behavioural Disengagement**: Because ListenBrainz relies on client plugins, mobile scrobblers, and third-party API bridges, an abrupt drop from `25–30` active days/month to `0` can be caused by device replacement or broken authentication tokens rather than a change in music consumption.
3. **Methodological Limitations**:
   - **Right-Censoring at `2017-12-31`**: Because the full table `listenbrainz1.listenbrainz.listen_analysis` contains partial-year data through `2018-07-24`, any user whose `last_active_date` in `2006–2017` is followed by a return in `2018` appears right-censored as of `2017-12-31` (this can be directly tested in a subsequent validation stage using the `2018` records).
   - **Daily Indicator vs. Intra-Day Intensity**: Using distinct active UTC days (`0–30` per month) prevents heavy single-day track counts from skewing frequency, but does not capture whether a daily listener reduced their daily listening time from several hours per day to a single track per day before stopping.

---

## 8. Reproducible SQL & Exported Data Files
- **BigQuery SQL Script**: [`sql/04_step3_final_inactivity_analysis.sql`](../sql/04_step3_final_inactivity_analysis.sql)
- **Summary Statistics CSV**: [`data/step3_final_inactivity_summary_stats.csv`](../data/step3_final_inactivity_summary_stats.csv)
- **Band Comparison CSV**: [`data/step3_frequency_comparison_by_band.csv`](../data/step3_frequency_comparison_by_band.csv)
- **Baseline Regularity Tier CSV**: [`data/step3_frequency_comparison_by_baseline_tier.csv`](../data/step3_frequency_comparison_by_baseline_tier.csv)
