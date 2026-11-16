# Step 3: Final Inactivity & Pre-Disengagement Behaviour Analysis

## 1. User-Level Analytical Table (`listenbrainz1.listenbrainz.step3_user_disengagement_analysis`)
To examine users' listening behaviour before their final observed inactivity period (`2006–2017` inclusive, cutoff `2017-12-31`), we construct the persistent BigQuery table `listenbrainz1.listenbrainz.step3_user_disengagement_analysis` containing **one row per scoped user (`N = 2,039` users)**, ordered by `final_inactive_days DESC`.

### Table Schema (12 Columns)

| Column | Type | Definition | Eligible / Non-Null Users (`N`) |
| :--- | :--- | :--- | ---: |
| **`user_name`** | `STRING` | Unique user identifier. | **2,039** |
| **`first_active_date`** | `DATE` | First observed UTC listening day (`DATE(listened_at)`). | **2,039** |
| **`last_active_date`** | `DATE` | Last observed UTC listening day (`DATE(listened_at)`). | **2,039** |
| **`total_active_days`** | `INT64` | Total distinct active UTC listening days across `2006–2017`. | **2,039** |
| **`total_listen_events`** | `INT64` | Total listening records (`listened_at`) across `2006–2017`. | **2,039** |
| **`final_inactive_days`** | `INT64` | Final incomplete (right-censored) inactivity gap in calendar days up to `2017-12-31`: `DATE_DIFF(DATE '2017-12-31', last_active_date, DAY)`. | **2,039** |
| **`previous_gap_1`** | `INT64` | Most recent completed inactivity gap (`inactive_days >= 1`) prior to `last_active_date` (`NULL` if the user has `0` completed gaps). | **1,972** |
| **`previous_gap_2`** | `INT64` | Second-most-recent completed inactivity gap (`inactive_days >= 1`) prior to `last_active_date` (`NULL` if `< 2` completed gaps). | **1,947** |
| **`previous_gap_3`** | `INT64` | Third-most-recent completed inactivity gap (`inactive_days >= 1`) prior to `last_active_date` (`NULL` if `< 3` completed gaps). | **1,913** |
| **`active_days_month_1`** | `INT64` | Distinct active listening days in **Month −1** (`29` days before `last_active_date` through `last_active_date`; `NULL` if `last_active_date - first_active_date < 29` days). | **1,958** |
| **`active_days_month_2`** | `INT64` | Distinct active listening days in **Month −2** (`59` to `30` days before `last_active_date`; `NULL` if `last_active_date - first_active_date < 59` days). | **1,925** |
| **`active_days_month_3`** | `INT64` | Distinct active listening days in **Month −3** (`89` to `60` days before `last_active_date`; `NULL` if `last_active_date - first_active_date < 89` days). | **1,890** |

---

## 2. Reproducible SQL Query
- BigQuery DDL script: [`sql/04_step3_final_inactivity_analysis.sql`](../sql/04_step3_final_inactivity_analysis.sql)
