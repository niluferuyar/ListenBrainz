# Step 3: Final Inactivity & Pre-Disengagement Behaviour Analysis

## 1. User-Level Analytical Table (`listenbrainz1.listenbrainz.step3_user_disengagement_analysis`)
To examine users' listening behaviour before their final observed inactivity period (`2006–2017` inclusive, cutoff `2017-12-31`), we construct the persistent BigQuery table `listenbrainz1.listenbrainz.step3_user_disengagement_analysis` containing **one row per scoped user (`N = 2,039` users)**, ordered by `final_inactive_days DESC`.

### Data Schema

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

---

## 2. Reproducible SQL Query
- BigQuery DDL script: [`sql/04_step3_final_inactivity_analysis.sql`](../sql/04_step3_final_inactivity_analysis.sql)
